import { useEffect, useState } from 'react';
import { ArrowUpRight, Music2 } from 'lucide-react';
import { isSpotifyCoverUrl, isSpotifyTrackUrl, type ListeningTrack } from '../../spotify-status/status';

const spotifyLogo = `${import.meta.env.BASE_URL}spotify/`;

type VisibleStatus = { status: 'playing' | 'last-played'; track: ListeningTrack };

function visibleStatus(data: Partial<VisibleStatus> | null): VisibleStatus | null {
  if (!data || (data.status !== 'playing' && data.status !== 'last-played')) return null;
  const { status, track } = data;
  if (typeof track?.title !== 'string' || typeof track.artist !== 'string' || !isSpotifyTrackUrl(track.url)) return null;
  return { status, track: { ...track, coverUrl: isSpotifyCoverUrl(track.coverUrl) ? track.coverUrl : undefined } };
}

export default function NowPlaying({ endpoint }: { endpoint: string }) {
  const [listening, setListening] = useState<VisibleStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;

    async function refresh() {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(endpoint, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        const status = response.ok ? visibleStatus(await response.json()) : null;
        if (!controller.signal.aborted) setListening(status);
      } catch {
        if (!controller.signal.aborted) setListening(null);
      } finally {
        inFlight = false;
      }
    }

    void refresh();
    const interval = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [endpoint]);

  if (!listening) return null;
  const { status, track } = listening;
  const playing = status === 'playing';

  return (
    <section aria-label="Spotify listening status" className="listening-status">
      <a
        href={track.url}
        target="_blank"
        rel="noopener noreferrer"
        title={`Listen on Spotify · ${track.title} by ${track.artist}`}
        className="listening-status-link"
      >
        {track.coverUrl ? (
          <img src={track.coverUrl} alt="" width={40} height={40} className="listening-status-art" />
        ) : (
          <span className="listening-status-art">
            <Music2 aria-hidden="true" size={15} />
          </span>
        )}
        <span className="listening-status-text">
          <span className="listening-status-label">
            <span aria-hidden="true" className={playing ? 'listening-status-dot is-playing' : 'listening-status-dot'} />
            {playing ? 'Now playing' : 'Last played'}
          </span>
          <span className="listening-status-track">
            <strong>{track.title}</strong><span> · {track.artist}</span>
          </span>
        </span>
        <span className="listening-status-provider">
          <img src={`${spotifyLogo}logo-white.png`} alt="Spotify" width={58} height={18} className="h-auto w-[58px] [.light_&]:hidden" />
          <img src={`${spotifyLogo}logo-black.png`} alt="Spotify" width={58} height={18} className="hidden h-auto w-[58px] [.light_&]:block" />
          <ArrowUpRight aria-hidden="true" size={14} />
        </span>
      </a>
    </section>
  );
}
