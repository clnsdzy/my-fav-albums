import { createAccessToken } from './playback.js';

export type Playlist = {
  private?: boolean;
  id: string;
  name: string;
  description: string;
  cover?: string;
  total?: number;
  minutes?: number;
};

type Entry = { item?: { duration_ms?: number }; track?: { duration_ms?: number } };
const owner = '31bigayxvaxxlrhxcgmifud7ztqi';

export function createPlaylistResponse(clientId?: string, refreshToken?: string) {
  const access = createAccessToken(clientId, refreshToken);
  return async function playlist(id: string, allowPrivate = false) {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
    const unavailable = (status: number) => Response.json(null, { status, headers });
    if (!/^[a-zA-Z0-9]{22}$/.test(id)) return unavailable(400);
    try {
      const response = await fetch('https://api.spotify.com/v1/playlists/' + id, {
        headers: { Authorization: 'Bearer ' + await access() },
        signal: AbortSignal.timeout(5000),
      });
      if (response.status === 401) access.invalidate();
      if (!response.ok) return unavailable(response.status === 404 ? 404 : 503);
      const data = await response.json();
      if ((data.public !== true && !(allowPrivate && data.public === false)) || data.owner?.id !== owner || data.id !== id) return unavailable(404);
      const page = data.items ?? data.tracks;
      const durations = page?.items?.map((row: Entry) => (row.item ?? row.track)?.duration_ms);
      const complete = durations?.length === page?.total && durations?.every(Number.isFinite);
      const result: Playlist = {
        id, name: data.name.trim(), cover: data.images?.[0]?.url, private: data.public === false,
        description: (data.description || '').replace(/<[^>]*>/g, '').replaceAll('&amp;', '&'),
        total: page?.total,
        minutes: complete ? Math.round(durations.reduce((a: number, b: number) => a + b, 0) / 60000) : undefined,
      };
      return Response.json(result, { headers: allowPrivate ? headers : { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
    } catch {
      return unavailable(503);
    }
  };
}
