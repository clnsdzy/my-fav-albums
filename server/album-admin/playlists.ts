import { AdminError } from './upload.js';

export async function updatePlaylists(current: string[], body: Record<string, unknown>, lookup: (id: string) => Promise<Response>) {
  const ids = body.ids;
  if (JSON.stringify(current) !== JSON.stringify(body.previous)) {
    throw new AdminError(409, 'Playlists changed elsewhere. Reload before saving.');
  }
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && /^[a-zA-Z0-9]{22}$/.test(id))
    || new Set(ids).size !== ids.length) throw new AdminError(400, 'Invalid or duplicate playlist.');
  const added = ids.filter(id => !current.includes(id));
  if (added.length > 1) throw new AdminError(400, 'Add one playlist at a time.');
  for (const id of added) {
    const response = await lookup(id);
    if (response.status === 404) throw new AdminError(400, 'Choose a public playlist owned by clnsdzy.');
    if (!response.ok || (await response.json())?.id !== id) throw new AdminError(503, 'Could not verify the playlist with Spotify.');
  }
  return ids as string[];
}
