import { useEffect, useRef, useState } from 'react';
import { Music2 } from 'lucide-react';
import { isSpotifyCoverUrl, isSpotifyTrackUrl, type ListeningTrack } from '../../spotify-status/status';
import spotifyIcon from '../assets/streaming/spotify.svg';
import { SpotifyDisplay } from './SpotifyDisplay';

type VisibleStatus = { status: 'playing' | 'last-played'; track: ListeningTrack };

function visibleStatus(data: Partial<VisibleStatus> | null): VisibleStatus | null {
  if (!data || (data.status !== 'playing' && data.status !== 'last-played')) return null;
  const { status, track } = data;
  if (typeof track?.title !== 'string' || typeof track.artist !== 'string' || !isSpotifyTrackUrl(track.url)) return null;
  return { status, track: { ...track, coverUrl: isSpotifyCoverUrl(track.coverUrl) ? track.coverUrl : undefined } };
}

export default function NowPlaying({ endpoint, consoleMode = false }: { endpoint: string; consoleMode?: boolean }) {
  const [listening, setListening] = useState<VisibleStatus | null>(null);
  const displayLink = useRef<HTMLAnchorElement>(null);
  const stale = useRef(false);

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
        if (!response.ok) throw new Error('Spotify status unavailable');
        const status = visibleStatus(await response.json());
        if (!controller.signal.aborted) {
          stale.current = false;
          setListening(status);
        }
      } catch {
        if (!controller.signal.aborted) {
          const keepLink = consoleMode && document.activeElement === displayLink.current && !!displayLink.current;
          stale.current = keepLink;
          setListening(previous => keepLink && previous ? { ...previous, status: 'last-played' } : null);
        }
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
  }, [endpoint, consoleMode]);

  if (consoleMode) return <SpotifyDisplay listening={listening} linkRef={displayLink} onBlur={() => {
    if (stale.current) { stale.current = false; setListening(null); }
  }} />;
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
          <span className={playing ? 'listening-status-label is-playing' : 'listening-status-label'}>
            {playing ? (
              <span aria-hidden="true" className="listening-status-equalizer">
                <span /><span /><span />
              </span>
            ) : <span aria-hidden="true" className="listening-status-dot" />}
            {playing ? 'Now playing' : 'Last played'}
          </span>
          <span className="listening-status-track">
            <strong>{track.title}</strong>
            <span className="listening-status-artist">{track.artist}</span>
          </span>
        </span>
        <img src={spotifyIcon} className="listening-status-logo" alt="Spotify" width={22} height={22} />
      </a>
    </section>
  );
}
