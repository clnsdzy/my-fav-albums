import type { ListeningTrack } from '../../spotify-status/status';
import type { Ref } from 'react';
import spotifyIcon from '../assets/streaming/spotify.svg';

export function SpotifyDisplay({ listening, linkRef, onBlur }: {
  listening?: { status: 'playing' | 'last-played'; track: ListeningTrack } | null;
  linkRef?: Ref<HTMLAnchorElement>;
  onBlur?: () => void;
}) {
  if (!listening) return <span className="turntable__idle"><img src={spotifyIcon} alt="Spotify"/> <span>Spotify · Standby</span></span>;
  const { status, track } = listening;
  return <a ref={linkRef} onBlur={onBlur} className="turntable__status" data-playing={status === 'playing'} href={track.url} target="_blank" rel="noopener noreferrer"
    title={`${status === 'playing' ? 'Now playing' : 'Last played'} · ${track.title} by ${track.artist}`}>
    <img src={spotifyIcon} alt="Spotify"/>
    <span className="turntable__status-text"><span>{status === 'playing' ? 'Now playing' : 'Last played'}</span>
      <strong>{track.title}</strong><span>{track.artist}</span>
    </span>
  </a>;
}
