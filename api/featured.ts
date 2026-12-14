import { playlistCatalog } from '../server/album-admin/github.js';
import { featuredPlaylist, privateLookup } from '../server/album-admin/playlists.js';

export async function GET(request: Request) {
  const token = process.env.ALBUM_ADMIN_GITHUB_TOKEN;
  const headers = { 'Cache-Control': 'no-store' };
  if (!token) return Response.json(null, { status: 503, headers });
  try {
    const { ids } = await playlistCatalog(token);
    const id = new URL(request.url).searchParams.get('id');
    if (id === null) return Response.json({ ids }, { headers });
    return await featuredPlaylist(ids, id, privateLookup);
  } catch {
    return Response.json(null, { status: 503, headers });
  }
}
