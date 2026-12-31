import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { MY_ALBUMS } from '../albums';
import oakGrain from '../assets/oak-grain.svg';
import { Turntable } from './Turntable';
import './studio-console.css';

const spineColors = [
  '#743d32', '#d3ac72', '#263e4a', '#c07b50', '#777954', '#dbceaa', '#423d3c',
  '#a14737', '#66808a', '#c5a157', '#493d32', '#d8b887', '#485c49', '#8f5848',
  '#aa8f70', '#3a4655', '#b66f40', '#dfcf9d', '#6d5145', '#8b3433', '#526661',
  '#d1a86f', '#493c37', '#9a7052', '#c1b69b', '#506272', '#a8593e', '#82694b',
  '#d6b876', '#4d5242', '#96513c', '#b9a27b', '#394c53', '#c48756', '#69594d',
  '#baaa86',
];

function CrateArtwork() {
  return (
    <svg viewBox="0 0 360 160" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="crate-front" x2=".08" y2="1">
          <stop stopColor="var(--crate-light)" />
          <stop offset=".22" stopColor="var(--crate-mid)" />
          <stop offset=".78" stopColor="var(--crate-dark)" />
          <stop offset="1" stopColor="var(--crate-edge)" />
        </linearGradient>
        <linearGradient id="crate-side" x2="1" y2=".8">
          <stop stopColor="var(--crate-side-light)" />
          <stop offset="1" stopColor="var(--crate-side-dark)" />
        </linearGradient>
        <clipPath id="crate-face">
          <path d="M44 83L331 77V142L44 151Z" />
        </clipPath>
      </defs>
      <path d="M18 62L306 57 346 62 331 88 44 98Z" fill="#5b351d" />
      <path d="M18 62L306 57 306 63 22 69Z" fill="#e1a862" />
      <path d="M24 29L334 18 346 25 331 94 32 98Z" fill="#34291e" />
      {spineColors.map((color, index) => {
        const x = 30 + index * 8.45;
        const height = 76 + ((index * 7 + 3) % 6);
        const width = 5.2 + ((index * 3) % 4) / 10;
        const tilt = -5 + ((index % 3) - 1) * 0.35;
        return (
          <g key={index} transform={`translate(${x} 91) rotate(${tilt})`}>
            <path d={`M0 -${height}l10 -5h${width}l-10 5Z`}
              fill={color} stroke="#493b2c" strokeWidth=".45" />
            <path d={`M0 -${height}l10 -5h${width}l-10 5Z`}
              fill="#f7dfaa" fillOpacity=".32" />
            <rect x="0" y={-height} width={width} height={height} fill={color} />
            <path d={`M.8 -${height - 1}V-1`} stroke="#f9e3ad" strokeOpacity=".45" strokeWidth=".55" />
            <path d={`M1 -${height - 5}h${width - 1}M1 -5h${width - 1}`}
              stroke="#f2d69a" strokeOpacity=".72" strokeWidth=".8" />
            <path d={`M${width / 2} -${height - 12}v${Math.max(8, height - 28)}`}
              stroke="#32291f" strokeOpacity=".65" strokeWidth="1.1" strokeDasharray="2 1 4 2 1 1" />
          </g>
        );
      })}
      <path d="M18 62L44 83V151L18 125Z" fill="url(#crate-side)" stroke="#865122" strokeWidth="1" />
      <path d="M331 77L346 62V125L331 142Z" fill="#94602f" />
      <path d="M44 83L331 77V142L44 151Z" fill="url(#crate-front)" stroke="#865122" strokeWidth="1" />
      <image href={oakGrain} x="40" y="79" width="300" height="74"
        preserveAspectRatio="none" clipPath="url(#crate-face)" opacity=".72" />
      <path d="M18 62L44 83 331 77 346 62 332 76 44 88Z" fill="#edba75" />
      <path d="M44 88L331 82M44 149L331 140" stroke="#f3c783" strokeOpacity=".7" fill="none" />
      <g fill="#885022" stroke="#e6ad66" strokeWidth=".7">
        {[0, 1, 2, 3].map(i => (
          <path key={i} d={`M44 ${90 + i * 14}l10 -2 -2 8 -8 2z M322 ${84 + i * 14}l9 -1v8l-7 2z`} />
        ))}
      </g>
      <path d="M33 81Q24 104 48 113L95 111" stroke="#52331c" strokeWidth="2.2" fill="none" />
      <path d="M33 81Q24 104 48 113L95 111" stroke="#d4a66b" strokeWidth=".8" fill="none" />
    </svg>
  );
}

export function StudioConsole({ onBrowse, listeningStatus }: { onBrowse: (event: MouseEvent<HTMLAnchorElement>) => void; listeningStatus: ReactNode }) {
  return (
    <section className="studio-console" aria-label="Record console">
      <div className="studio-console__inner">
        <Link className="studio-crate" to="/?view=all" state={{ focusCollection: true }}
          id="wall-crate-link" onClick={event => {
            if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onBrowse(event);
          }}>
          <CrateArtwork />
          <span className="studio-crate__tag">
            Browse all {MY_ALBUMS.length} <ArrowUpRight aria-hidden="true" />
          </span>
        </Link>
        <div className="studio-console__turntable">
          <Turntable listeningStatus={listeningStatus} />
        </div>
      </div>
    </section>
  );
}
