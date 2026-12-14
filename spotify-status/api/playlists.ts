import { createPlaylistResponse } from '../playlists.js';

const lookup = createPlaylistResponse(process.env.SPOTIFY_CLIENT_ID, process.env.SPOTIFY_REFRESH_TOKEN);

export function GET(request: Request) {
  return lookup(new URL(request.url).searchParams.get('id') ?? '');
}
