import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Album } from '../types';
import oakGrain from '../assets/oak-grain.svg';
import { SpotifyAlbumPlayer, type PlaybackState } from './SpotifyAlbumPlayer';
import './listening-desk.css';

function DeskTurntable({ playback }: { playback: PlaybackState }) {
  const id = useId().replace(/:/g, '');
  const paint = (name: string) => `url(#${id}-${name})`;
  const top = 'M12 118L50 36Q54 28 67 28H611Q624 28 630 38L667 118Z';
  return (
    <svg className="listening-desk__deck" data-playback={playback} viewBox="0 18 680 190" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wood`} x2=".2" y2="1">
          <stop stopColor="var(--desk-wood-light)" /><stop offset=".35" stopColor="var(--desk-wood-mid)" />
          <stop offset=".7" stopColor="var(--desk-wood-dark)" /><stop offset="1" stopColor="var(--desk-wood-edge)" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x2="1" y2=".2">
          <stop stopColor="#50483b" /><stop offset=".13" stopColor="#aaa18b" />
          <stop offset=".26" stopColor="#f1dfbd" /><stop offset=".42" stopColor="#a79b85" />
          <stop offset=".58" stopColor="#655b4a" /><stop offset=".78" stopColor="#e0cfac" />
          <stop offset="1" stopColor="#6e6250" />
        </linearGradient>
        <radialGradient id={`${id}-felt`} cx="40%" cy="25%" r="80%">
          <stop stopColor="#43413a" /><stop offset=".55" stopColor="#252622" />
          <stop offset="1" stopColor="#111310" />
        </radialGradient>
        <pattern id={`${id}-fiber`} width="5" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 1l2 .5M3 3l2 -1" stroke="#a39d8b" strokeWidth=".55" opacity=".35" />
          <circle cx="3" cy="1" r=".45" fill="#0d100e" />
        </pattern>
        <radialGradient id={`${id}-vinyl`} cx="42%" cy="35%" r="70%">
          <stop stopColor="#393b3b" /><stop offset=".5" stopColor="#191a1b" />
          <stop offset=".9" stopColor="#101112" /><stop offset="1" stopColor="#37383a" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#e5e9ef" stopOpacity=".23" />
          <stop offset=".32" stopColor="#e5e9ef" stopOpacity="0" />
          <stop offset=".55" stopColor="#e5e9ef" stopOpacity=".02" />
          <stop offset=".73" stopColor="#e5e9ef" stopOpacity=".16" />
          <stop offset="1" stopColor="#e5e9ef" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-contact`} x="-20%" y="-120%" width="140%" height="340%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={`${id}-top`}><path d={top} /></clipPath>
        <clipPath id={`${id}-front`}><path d="M12 118H667V169Q667 176 658 176H20Q12 176 12 168Z" /></clipPath>
      </defs>
      <ellipse cx="342" cy="183" rx="326" ry="9" fill="#241408" opacity=".8" filter={paint('contact')} />
      {[53, 596].map(x => (
        <g key={x}>
          <path d={`M${x} 162h36l-4 21q-14 5 -29 0Z`} fill={paint('metal')} stroke="#59412a" />
          <path d={`M${x + 3} 180q15 5 30 0l-1 4q-15 5 -28 0Z`} fill="#34281d" />
        </g>
      ))}
      <path d={top} fill={paint('wood')} stroke="#805024" strokeWidth="2" />
      <image href={oakGrain} x="10" y="28" width="660" height="92" preserveAspectRatio="none"
        clipPath={paint('top')} opacity=".66" />
      <path d="M18 121L54 39Q57 33 68 33H610Q622 33 626 42L661 121"
        fill="none" stroke="#f0b778" strokeWidth="1.4" opacity=".7" />
      <path d="M12 118H667V169Q667 176 658 176H20Q12 176 12 168Z" fill={paint('wood')} stroke="#693c20" />
      <image href={oakGrain} x="12" y="118" width="655" height="58" preserveAspectRatio="none"
        clipPath={paint('front')} opacity=".8" />
      <path d="M14 117Q340 114 665 117L667 123H12Z" fill="#d89a53" stroke="#845127" />
      <path d="M18 171H660" stroke="#e4a65d" opacity=".75" />
      <g transform="translate(246 74) scale(1.35 1.12) translate(-224 -74)">
        <ellipse cx="224" cy="88" rx="155" ry="44" fill="#422a1a" opacity=".64" />
        <path d="M70 78A154 42 0 0 0 378 78V90A154 42 0 0 1 70 90Z" fill={paint('metal')} stroke="#61513c" />
        <ellipse cx="224" cy="77" rx="154" ry="42" fill={paint('metal')} stroke="#665945" />
        <ellipse cx="224" cy="74" rx="148" ry="39" fill={paint('felt')} stroke="#181b17" />
        <ellipse cx="224" cy="74" rx="147" ry="38" fill={paint('fiber')} opacity=".65" />
        <g className="listening-desk__record" transform="translate(224 73) scale(1 .255)">
          <circle cy="3" r="143" fill="#08090a" />
          <circle r="143" fill={paint('vinyl')} stroke="#454649" strokeWidth="1.5" />
          {Array.from({ length: 39 }, (_, i) => (
            <circle key={i} r={48 + i * 2.35} fill="none" stroke={i % 7 === 0 ? '#454648' : '#303133'} strokeWidth={i % 7 === 0 ? 1.2 : .7} />
          ))}
          <g className="listening-desk__record-rotation">
            <circle r="43" fill="var(--vinyl-label, #c59b4f)" stroke="#101010" strokeWidth="2" />
            <circle r="36" fill="none" stroke="#171717" strokeOpacity=".42" strokeWidth="1" />
            <path d="M-22 -17h44M-16 -12h32M-20 17h40M-12 22h24" stroke="#171717" strokeOpacity=".65" strokeWidth="2" />
            <path d="M-31 -3l6 -3v6Z" fill="#f5e6c4" />
            <circle r="5" fill="#181919" />
          </g>
          <circle r="140" fill={paint('shine')} pointerEvents="none" />
        </g>
        <path d="M222 74V63Q224 61 226 63V74Z" fill={paint('metal')} />
        <ellipse cx="224" cy="63" rx="2" ry="1" fill="#e8d6ae" />
      </g>
      <ellipse cx="562" cy="59" rx="27" ry="9" fill="#50301b" opacity=".65" />
      <path d="M540 51V60Q562 71 585 60V51Z" fill={paint('metal')} stroke="#5c4a34" />
      <ellipse cx="562" cy="51" rx="22" ry="8" fill={paint('metal')} />
      <path d="M555 51V39Q562 35 569 39V51Z" fill={paint('metal')} stroke="#66533a" />
      {/* Rotate in the plane of the record, then project the arm back into the desk view. */}
      <g transform="translate(562 39) scale(1 .3)">
        <g className="listening-desk__tonearm">
          <g transform="scale(1 3.333333) translate(-562 -39)">
            <path d="M562 39Q548 38 537 47L504 66Q485 76 475 86L465 93"
              fill="none" stroke="#493b2a" strokeWidth="8" strokeLinecap="round" />
            <path d="M562 37Q548 36 537 45L504 64Q485 74 475 84L465 91"
              fill="none" stroke={paint('metal')} strokeWidth="5" strokeLinecap="round" />
            <path d="M466 83l19 -10 5 8 -19 10Z" fill="#35322a" stroke="#211b14" />
            <path d="M465 89l8 3 -5 5 -7 -4Z" fill="#a6874c" />
          </g>
        </g>
      </g>
      <ellipse cx="56" cy="151" rx="18" ry="11" fill="#53311b" opacity=".7" />
      <path d="M39 145V155Q56 166 73 155V145Z" fill={paint('metal')} stroke="#57442e" />
      <ellipse cx="56" cy="145" rx="17" ry="8" fill={paint('metal')} stroke="#6b573b" />
      <path d="M55 139l2 4" stroke="#4c3923" strokeWidth="1.5" />
    </svg>
  );
}

function DeskReceiver() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="listening-desk__receiver-art" viewBox="0 0 680 170" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wood`} x2="0" y2="1">
          <stop stopColor="var(--desk-wood-light)" /><stop offset=".28" stopColor="var(--desk-wood-mid)" />
          <stop offset=".7" stopColor="var(--desk-wood-dark)" /><stop offset="1" stopColor="#583018" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x2="1" y2=".7">
          <stop stopColor="#5c5140" /><stop offset=".23" stopColor="#e8d6ae" />
          <stop offset=".46" stopColor="#a99a7c" /><stop offset=".7" stopColor="#e2d0a9" />
          <stop offset="1" stopColor="#65543a" />
        </linearGradient>
        <clipPath id={`${id}-body`}><path d="M10 48H670V143Q670 149 662 149H18Q10 149 10 143Z" /></clipPath>
        <filter id={`${id}-contact`} x="-20%" y="-120%" width="140%" height="340%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <ellipse cx="342" cy="158" rx="327" ry="6" fill="#241408" opacity=".8" filter={`url(#${id}-contact)`} />
      {[28, 616].map(x => (
        <path key={x} d={`M${x} 138h34l-3 19q-15 5 -28 0Z`} fill={`url(#${id}-metal)`} stroke="#51412a" />
      ))}
      <path d="M10 48L31 22H647L670 48Z" fill="#c48949" stroke="#795024" />
      <image href={oakGrain} x="31" y="22" width="616" height="26" preserveAspectRatio="none" opacity=".75" />
      <path d="M10 48H670V143Q670 149 662 149H18Q10 149 10 143Z" fill={`url(#${id}-wood)`} stroke="#6c3c1c" />
      <image href={oakGrain} x="10" y="48" width="660" height="101" preserveAspectRatio="none"
        clipPath={`url(#${id}-body)`} opacity=".75" />
      <path d="M12 49H668M16 145H664" stroke="#e8ad69" strokeWidth="2" opacity=".75" />
      <rect x="27" y="52" width="539" height="94" rx="5" fill="#201a13" stroke="#e1a25d" strokeWidth="2" />
      <circle cx="619" cy="99" r="27" fill="#4c321d" />
      <circle cx="619" cy="96" r="24" fill={`url(#${id}-metal)`} stroke="#6c5738" strokeWidth="2" />
      <path d="M619 76v5" stroke="#51402a" strokeWidth="2" />
    </svg>
  );
}

export function ListeningDesk({ album, playback, setPlayback, initialExpanded = false, onExpandedChange }: {
  album: Album; playback: PlaybackState; setPlayback: (state: PlaybackState) => void;
  initialExpanded?: boolean; onExpandedChange?: (expanded: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const focusOnExpand = useRef(false);
  const playerId = useId();
  const player = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!expanded || !focusOnExpand.current) return;
    focusOnExpand.current = false;
    const element = player.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const bounds = element.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [expanded]);
  return (
    <section className={`listening-desk${expanded && album.spotify_id ? ' listening-desk--expanded' : ''}`}
      aria-label="Listening desk">
      <div className="listening-desk__inner">
        <DeskTurntable playback={playback} />
        {album.spotify_id && <>
          <DeskReceiver />
          {expanded && <span className="listening-desk__open-label" aria-hidden="true">Spotify tracklist below</span>}
          <button type="button" className="listening-desk__disclosure" aria-expanded={expanded}
            aria-controls={playerId} onClick={() => {
              focusOnExpand.current = !expanded;
              setExpanded(!expanded);
              onExpandedChange?.(!expanded);
            }}>
            {expanded ? 'Hide tracklist' : 'View tracklist'}
            {expanded ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
          </button>
          <div className="listening-desk__player" id={playerId} ref={player}
            tabIndex={expanded ? -1 : undefined} role={expanded ? 'region' : undefined}
            aria-label={expanded ? 'Spotify tracklist' : undefined}>
            <SpotifyAlbumPlayer key={album.spotify_id} spotifyId={album.spotify_id}
              title={`${album.album} on Spotify`} expanded={expanded} onPlaybackChange={setPlayback} />
          </div>
        </>}
      </div>
    </section>
  );
}
