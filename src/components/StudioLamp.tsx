import { useId, useRef } from 'react';
import type { PointerEvent } from 'react';
import './studio-lamp.css';

interface StudioLampProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const filamentPath = 'M34 215 L39 176 Q40 171 42 177 L44 218 Q46 224 48 218 L50 177 Q52 171 54 177 L58 215 Q56 222 53 218 L50 180 M34 215 Q37 222 39 215 L42 180';

export function StudioLamp({ theme, toggleTheme }: StudioLampProps) {
  const id = useId().replace(/:/g, '');
  const paint = (name: string) => `url(#${id}-${name})`;
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const acceptedPointer = useRef<number | null>(null);
  const chain = useRef<SVGGElement>(null);
  const suppressClick = useRef(false);
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  function begin(event: PointerEvent<SVGGElement>) {
    if (start.current || !event.isPrimary || event.button !== 0 || acceptedPointer.current !== event.pointerId) return;
    start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.classList.add('is-pulling');
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<SVGGElement>) {
    if (start.current?.id !== event.pointerId) return;
    const scale = event.currentTarget.getScreenCTM()?.a || 1;
    const pull = Math.min(24, Math.max(0, event.clientY - start.current.y)) / scale;
    chain.current?.style.setProperty('--lamp-pull', `${pull}px`);
    chain.current?.style.setProperty('--chain-scale', String(1 + pull / 138));
  }

  function end(event: PointerEvent<SVGGElement>, cancelled = false) {
    if (start.current?.id !== event.pointerId) return;
    const distance = event.clientY - start.current.y;
    const sideways = Math.abs(event.clientX - start.current.x);
    start.current = null;
    event.currentTarget.classList.remove('is-pulling');
    chain.current?.style.removeProperty('--lamp-pull');
    chain.current?.style.removeProperty('--chain-scale');
    if (cancelled || Math.abs(distance) >= 12 || sideways >= 12) {
      suppressClick.current = true;
      if (!cancelled && distance >= 12 && distance > sideways) toggleTheme();
    }
  }

  return (
    <button type="button" className="studio-lamp" data-lit={theme === 'dark'}
      aria-label={label} title={label}
      onPointerDownCapture={(event) => {
        if (start.current || !event.isPrimary || event.button !== 0) return;
        acceptedPointer.current = event.pointerId;
        suppressClick.current = false;
      }}
      onClick={(event) => {
        const pointerId = (event.nativeEvent as globalThis.PointerEvent).pointerId;
        if (event.detail !== 0 && (start.current || (pointerId !== undefined && pointerId !== acceptedPointer.current))) return;
        if (suppressClick.current && event.detail !== 0) {
          suppressClick.current = false;
          return;
        }
        toggleTheme();
      }}>
      <svg viewBox="0 0 100 300" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${id}-cord`}>
            <stop stopColor="#08090a"/><stop offset=".25" stopColor="#282527"/>
            <stop offset=".5" stopColor="#101012"/><stop offset=".74" stopColor="#35302c"/><stop offset="1" stopColor="#080808"/>
          </linearGradient>
          <linearGradient id={`${id}-brass`}>
            <stop stopColor="#3e230e"/><stop offset=".1" stopColor="#885018"/>
            <stop offset=".24" stopColor="#e2a54d"/><stop offset=".34" stopColor="#ffe08a"/>
            <stop offset=".46" stopColor="#a7641e"/><stop offset=".65" stopColor="#73400f"/>
            <stop offset=".8" stopColor="#d39436"/><stop offset=".93" stopColor="#f4bd5c"/><stop offset="1" stopColor="#542b0c"/>
          </linearGradient>
          <linearGradient id={`${id}-glass`} x1="0" x2="1" y1="0" y2=".2">
            <stop stopColor="#fff4d4" stopOpacity=".65"/><stop offset=".09" stopColor="#c5a16d" stopOpacity=".16"/>
            <stop offset=".28" stopColor="#fff6df" stopOpacity=".06"/><stop offset=".7" stopColor="#e6c593" stopOpacity=".12"/>
            <stop offset=".91" stopColor="#ffe9bb" stopOpacity=".32"/><stop offset="1" stopColor="#fff2ca" stopOpacity=".75"/>
          </linearGradient>
          <radialGradient id={`${id}-bead`} cx="30%" cy="24%" r="80%">
            <stop stopColor="#fff0ab"/><stop offset=".28" stopColor="#e6ac4e"/><stop offset=".65" stopColor="#9b5419"/><stop offset="1" stopColor="#4a260c"/>
          </radialGradient>
          <linearGradient id={`${id}-wood`}>
            <stop stopColor="#51230e"/><stop offset=".22" stopColor="#a64b1e"/><stop offset=".42" stopColor="#e49443"/>
            <stop offset=".6" stopColor="#a64d1c"/><stop offset=".83" stopColor="#703011"/><stop offset="1" stopColor="#411b0d"/>
          </linearGradient>
          <radialGradient id={`${id}-halo`}>
            <stop stopColor="#ffbd48" stopOpacity=".52"/><stop offset=".45" stopColor="#ff961d" stopOpacity=".23"/><stop offset="1" stopColor="#ff8b14" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id={`${id}-warmth`}>
            <stop stopColor="#ffe9a3" stopOpacity=".48"/><stop offset=".48" stopColor="#ffb640" stopOpacity=".25"/>
            <stop offset="1" stopColor="#ff9b24" stopOpacity="0"/>
          </radialGradient>
          <filter id={`${id}-blur`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
        </defs>
        <ellipse className="studio-lamp__glow" cx="46" cy="197" rx="53" ry="76" fill={paint('halo')}/>
        <path d="M42 -4 Q40 20 43 43 T42 84 L42 95 H50 L50 84 Q53 65 50 43 T50 -4Z" fill={paint('cord')}/>
        {Array.from({ length: 23 }, (_, n) => <path key={n} d={`M42 ${n * 4 - 3} Q45 ${n * 4 + 1} 50 ${n * 4 + 5}`} fill="none" stroke="#74685a" strokeOpacity=".44" strokeWidth="1.1"/>)}
        <g stroke="#4a270d" strokeWidth=".8">
          <path d="M40 86 Q46 83 52 86 L52 98 H40Z" fill={paint('brass')}/>
          <path d="M35 98 Q46 94 57 98 L59 104 H33Z" fill={paint('brass')}/>
          <path d="M34 104 Q46 101 58 104 L58 133 Q46 137 34 133Z" fill={paint('brass')}/>
          {Array.from({ length: 11 }, (_, n) => <path key={n} d={`M${35 + n * 2.2} 106 v25`} stroke="#f2ba60" strokeOpacity=".45" strokeWidth=".7"/>)}
          {[102, 107, 130, 134, 139, 143].map(y => <path key={y} d={`M32 ${y} Q46 ${y - 3} 60 ${y} L60 ${y + 2} Q46 ${y - 1} 32 ${y + 2}Z`} fill={paint('brass')}/>)}
          <path d="M35 143 H57 L55 150 H37Z" fill={paint('brass')}/>
          <path d="M58 116 Q68 113 74 119 L74 125 Q68 121 58 124Z" fill={paint('brass')}/>
          <ellipse cx="74" cy="122" rx="3" ry="5" fill={paint('bead')}/>
        </g>
        <path d="M37 148 C37 162 24 177 19 199 C13 223 24 238 45 240 C66 240 78 225 72 201 C67 179 55 161 55 148Z" fill={paint('glass')} stroke="#c69b61" strokeWidth="1.25"/>
        <g className="studio-lamp__glow">
          <ellipse cx="46" cy="198" rx="23" ry="39" fill={paint('warmth')}/>
          <path d="M37 150 C37 164 24 178 20 200 C15 222 25 237 45 239 C65 239 76 224 71 201 C66 180 55 162 55 150" fill="none" stroke="#ffd884" strokeWidth=".8"/>
        </g>
        <g fill="none" strokeLinecap="round">
          <path d="M41 151 L41 171 L34 216 M51 151 L51 171 L58 216" stroke="#776343" strokeWidth="1.2"/>
          <path d="M42 153 Q46 158 50 153 M43 160 L43 173 H49 V160" stroke="#bba783" strokeWidth="1"/>
          <path d={filamentPath} stroke="#8f6336" strokeWidth=".85"/>
          <g className="studio-lamp__filament">
            <path d={filamentPath} stroke="#ffad32" strokeWidth="4" filter={paint('blur')}/>
            <path d={filamentPath} stroke="#fff0a5" strokeWidth="1.7"/>
          </g>
          <path d="M34 158 C31 174 20 191 21 209 M25 215 Q27 228 38 232 M58 163 C64 181 71 197 69 211" stroke="#fff1ce" strokeWidth="1.7" opacity=".8"/>
          <path d="M28 183 Q22 199 24 206 M62 183 Q67 195 67 200 M42 236 Q51 237 57 233" stroke="#fff6dc" strokeWidth=".8" opacity=".75"/>
        </g>
        <g ref={chain} className="studio-lamp__chain" onPointerDown={begin} onPointerMove={move}
          onPointerUp={end} onPointerCancel={(event) => end(event, true)}
          onLostPointerCapture={(event) => end(event, true)}>
          <g className="studio-lamp__beads">
            <path d="M74 126 L77 264" stroke="#5d3214" strokeWidth="1.8" fill="none"/>
            {Array.from({ length: 27 }, (_, n) => <circle key={n} cx={74.6 + n * 3 / 26} cy={128.8 + n * 134 / 26} r="1.75" fill="#321a0a" opacity=".4"/>)}
            {Array.from({ length: 27 }, (_, n) => <circle key={n} cx={74 + n * 3 / 26} cy={128 + n * 134 / 26} r="1.65" fill={paint('bead')} stroke="#61330f" strokeWidth=".35"/>)}
          </g>
          <g className="studio-lamp__pull">
            <ellipse cx="78" cy="294" rx="6" ry="1.4" fill="#321a0a" opacity=".35"/>
            <path d="M74 265 Q77 263 80 265 L80 269 Q77 271 74 269Z" fill={paint('brass')}/>
            <path d="M77 269 C75 273 70 278 70 284 C70 295 84 295 84 284 C84 278 79 273 77 269Z" fill={paint('wood')} stroke="#57270d" strokeWidth=".8"/>
            <path d="M76 274 Q72 283 74 289 M79 275 Q83 285 80 290" fill="none" stroke="#f2a753" strokeOpacity=".45" strokeWidth=".7"/>
          </g>
          <rect x="65" y="118" width="29" height="180" fill="transparent"/>
          <rect x="37" y="244" width="63" height="54" fill="transparent"/>
        </g>
      </svg>
    </button>
  );
}
