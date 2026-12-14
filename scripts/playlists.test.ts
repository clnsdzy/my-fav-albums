import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlaylistResponse } from '../spotify-status/playlists';
import { featuredPlaylist, updatePlaylists } from '../server/album-admin/playlists';

const id = 'a'.repeat(22);
const other = 'b'.repeat(22);

test('only public playlists belonging to the curator pass verification', async t => {
  const playlist = { id, name: 'Mix', public: false, owner: { id: '31bigayxvaxxlrhxcgmifud7ztqi' } };
  t.mock.method(globalThis, 'fetch', async (url: string) => Response.json(
    url.includes('/api/token') ? { access_token: 'test', expires_in: 3600 } : playlist
  ));
  const lookup = createPlaylistResponse('test', 'test');
  assert.equal((await featuredPlaylist([], id, lookup)).status, 404);
  assert.equal((await featuredPlaylist([id], id, lookup)).status, 404);
  assert.equal((await featuredPlaylist(['private:' + other], id, lookup)).status, 404);
  const shared = await featuredPlaylist(['private:' + id], id, lookup);
  assert.equal((await shared.json()).private, true);
  assert.equal(shared.headers.get('Cache-Control'), 'no-store');
  const add = () => updatePlaylists([], { previous: [], ids: [id] }, lookup);
  await assert.rejects(add, /ownership/);
  playlist.public = true;
  assert.deepEqual(await add(), [id]);
  playlist.owner.id = 'someone-else';
  assert.equal((await featuredPlaylist(['private:' + id], id, lookup)).status, 404);
  await assert.rejects(add, /ownership/);
  assert.equal((await lookup('../me')).status, 400);
});

test('preserve custom order and allow removal when Spotify is offline', async () => {
  const previous = [id, other];
  const change = (ids: string[]) => updatePlaylists(previous, { previous, ids }, async () => assert.fail());
  assert.deepEqual(await change([other, id]), [other, id]);
  assert.deepEqual(await change([other]), [other]);
  await assert.rejects(change([id, id]), /duplicate/);
  await assert.rejects(updatePlaylists([], { previous, ids: [] }, async () => assert.fail()), /changed elsewhere/);
});

test('sharing is explicit per playlist and cannot create a duplicate', async () => {
  const key = 'private:' + id;
  const lookup = async (input: string) => {
    assert.equal(input, key);
    return Response.json({ id, private: true });
  };
  assert.deepEqual(await updatePlaylists([id], { previous: [id], ids: [key] }, lookup), [key]);
  await assert.rejects(updatePlaylists([id], { previous: [id], ids: [id, key] }, lookup), /duplicate/);
  await assert.rejects(updatePlaylists([], { previous: [], ids: [key] },
    async () => Response.json({ id: other })), /verify/);
});
