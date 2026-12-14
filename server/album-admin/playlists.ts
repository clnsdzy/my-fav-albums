import { AdminError } from './upload.js';
import { createPlaylistResponse } from '../../spotify-status/playlists.js';

export const privateLookup = createPlaylistResponse(process.env.SPOTIFY_CLIENT_ID, process.env.SPOTIFY_PLAYLIST_TOKEN);
export const rawId = (key: string) => key.replace(/^private:/, '');

export async function featuredPlaylist(ids: string[], id: string, lookup: typeof privateLookup) {
  if (!ids.includes('private:' + id)) return Response.json(null, { status: 404 });
  return lookup(id, true);
}

export async function updatePlaylists(current: string[], body: Record<string, unknown>, lookup: (id: string) => Promise<Response>) {
  const ids = body.ids;
  if (JSON.stringify(current) !== JSON.stringify(body.previous)) {
    throw new AdminError(409, 'Playlists changed elsewhere. Reload before saving.');
  }
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && /^(private:)?[a-zA-Z0-9]{22}$/.test(id))
    || new Set(ids.map(rawId)).size !== ids.length) throw new AdminError(400, 'Invalid or duplicate playlist.');
  const added = ids.filter(id => !current.includes(id));
  if (added.length > 1) throw new AdminError(400, 'Add one playlist at a time.');
  for (const id of added) {
    const response = await lookup(id);
    if (response.status === 404) throw new AdminError(400, 'Check ownership and visibility. For a private playlist, select the sharing option.');
    if (!response.ok || (await response.json())?.id !== rawId(id)) throw new AdminError(503, 'Could not verify the playlist with Spotify. Check playlist authorization.');
  }
  return ids as string[];
}
