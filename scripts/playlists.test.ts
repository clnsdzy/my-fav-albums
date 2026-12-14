import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlaylistResponse } from '../spotify-status/playlists';
import { updatePlaylists } from '../server/album-admin/playlists';

const id = 'a'.repeat(22);
const other = 'b'.repeat(22);

test('only public playlists belonging to the curator pass verification', async t => {
  const playlist = { id, name: 'Mix', public: false, owner: { id: '31bigayxvaxxlrhxcgmifud7ztqi' } };
  t.mock.method(globalThis, 'fetch', async (url: string) => Response.json(
    url.includes('/api/token') ? { access_token: 'test', expires_in: 3600 } : playlist
  ));
  const lookup = createPlaylistResponse('test', 'test');
  const add = () => updatePlaylists([], { previous: [], ids: [id] }, lookup);
  await assert.rejects(add, /public playlist/);
  playlist.public = true;
  assert.deepEqual(await add(), [id]);
  playlist.owner.id = 'someone-else';
  await assert.rejects(add, /public playlist/);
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
