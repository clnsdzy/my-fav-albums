import { useId, type ReactNode } from 'react';
import { SpotifyDisplay } from './SpotifyDisplay';
import './turntable.css';

export function Turntable({ listeningStatus }: { listeningStatus: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const paint = (name: string) => `url(#${id}-${name})`;
  const top = 'M14 96 L48 28 Q51 21 64 21 L618 21 Q631 21 636 31 L667 96Z';
  return (
    <div className="turntable">
      <svg viewBox="0 0 680 170" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${id}-top`} x1="0" y1="0" x2=".2" y2="1">
            <stop stopColor="#dfad6e"/><stop offset=".2" stopColor="#b77a3d"/><stop offset=".57" stopColor="#9d5929"/><stop offset="1" stopColor="#d7954f"/>
          </linearGradient>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#e4a15b"/><stop offset=".12" stopColor="#a75b29"/><stop offset=".55" stopColor="#87431e"/><stop offset=".88" stopColor="#a45b2a"/><stop offset="1" stopColor="#542a16"/>
          </linearGradient>
          <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2=".12">
            <stop stopColor="#4b4941"/><stop offset=".1" stopColor="#a49f91"/><stop offset=".23" stopColor="#f2e4c6"/>
            <stop offset=".35" stopColor="#a8a69c"/><stop offset=".51" stopColor="#716d62"/><stop offset=".68" stopColor="#d5cbbb"/>
            <stop offset=".83" stopColor="#eee0c6"/><stop offset="1" stopColor="#655d4e"/>
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#e7d6b3"/><stop offset=".2" stopColor="#938775"/><stop offset=".42" stopColor="#e3d6bc"/>
            <stop offset=".58" stopColor="#8a8071"/><stop offset=".85" stopColor="#4c4438"/><stop offset="1" stopColor="#c1a67c"/>
          </linearGradient>
          <radialGradient id={`${id}-vinyl`} cx="42%" cy="30%" r="70%">
            <stop stopColor="#3a3731"/><stop offset=".4" stopColor="#171817"/><stop offset=".65" stopColor="#292a27"/><stop offset="1" stopColor="#0b0d0d"/>
          </radialGradient>
          <linearGradient id={`${id}-label`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#f8d47b"/><stop offset=".45" stopColor="#d59b39"/><stop offset="1" stopColor="#9a611e"/>
          </linearGradient>
          <clipPath id={`${id}-topclip`}><path d={top}/></clipPath>
          <clipPath id={`${id}-frontclip`}><path d="M14 98 H667 V153 Q667 159 659 159 H21 Q14 159 14 152Z"/></clipPath>
          <filter id={`${id}-shadow`} x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
        </defs>
        <ellipse cx="340" cy="159" rx="326" ry="9" fill="#1e120b" opacity=".5" filter={paint('shadow')}/>
        {[57, 592].map(x => <g key={x}>
          <path d={`M${x} 144 h32 l-3 16 q-13 5 -27 0Z`} fill={paint('metal')} stroke="#3b2918" strokeWidth="1.5"/>
          <path d={`M${x + 2} 157 q14 4 28 0 l-1 4 q-13 5 -26 0Z`} fill="#30251b"/>
          {Array.from({ length: 8 }, (_, n) => <path key={n} d={`M${x + 4 + n * 3.2} 150 v7`} stroke="#e2d2b7" opacity=".45" strokeWidth=".75"/>)}
        </g>)}
        <path d={top} fill={paint('top')} stroke="#70421f" strokeWidth="2"/>
        <g clipPath={paint('topclip')} fill="none">
          {Array.from({ length: 38 }, (_, n) => <path key={n} d={`M0 ${18 + n * 2.5} Q150 ${13 + n * 2.5 + (n % 4) * 2} 325 ${18 + n * 2.5} T690 ${18 + n * 2.5 + (n % 3) * 2}`} stroke={n % 3 ? '#693614' : '#f6ba75'} strokeWidth={n % 5 === 0 ? 1.4 : .65} opacity={n % 3 ? '.28' : '.4'}/>)}
        </g>
        <path d="M20 101 L51 31 Q54 26 65 26 H617 Q628 26 632 34 L660 101" fill="none" stroke="#f3bb77" strokeWidth="1.4" opacity=".6"/>
        <path d="M14 98 H667 V153 Q667 159 659 159 H21 Q14 159 14 152Z" fill={paint('front')} stroke="#663719" strokeWidth="1.5"/>
        <g clipPath={paint('frontclip')} fill="none">
          {Array.from({ length: 23 }, (_, n) => <path key={n} d={`M8 ${108 + n * 1.9} Q140 ${103 + n * 1.9 + (n % 3) * 3} 290 ${108 + n * 1.9} T680 ${108 + n * 1.9}`} stroke={n % 3 ? '#4a240f' : '#ec9e56'} strokeWidth={n % 4 ? '.65' : '1.2'} opacity=".38"/>)}
        </g>
        <path d="M15 95 Q340 91 666 95 L667 100 Q340 97 14 100Z" fill="#d79651" stroke="#79421e" strokeWidth="1"/>
        <path d="M18 154 H661" stroke="#e59a50" opacity=".7"/>
        <ellipse cx="223" cy="76" rx="155" ry="46" fill="#3b2113" opacity=".65" filter={paint('shadow')}/>
        <path d="M70 66 A154 43 0 0 0 378 66 L378 77 A154 43 0 0 1 70 77Z" fill={paint('rim')} stroke="#5a4b38" strokeWidth="1"/>
        <ellipse cx="224" cy="66" rx="154" ry="43" fill={paint('metal')} stroke="#6c614e" strokeWidth="1.3"/>
        <ellipse cx="224" cy="63" rx="148" ry="40" fill={paint('vinyl')} stroke="#0a0b0a" strokeWidth="1.8"/>
        <g transform="translate(224 63) scale(1 .27)">
          <g className="turntable__record">
            {Array.from({ length: 27 }, (_, n) => <circle key={n} r={43 + n * 3.8} fill="none" stroke={n % 4 ? '#65645b' : '#9b9280'} strokeWidth={n % 4 ? '.65' : '1.1'} opacity={n % 4 ? '.37' : '.46'}/>)}
            <path d="M-138 -35 Q-90 -120 -20 -140 M18 140 Q90 120 135 42" fill="none" stroke="#c6ba99" strokeWidth="3" opacity=".3"/>
          </g>
        </g>
        <g transform="translate(224 63) scale(1 .27)">
          <g className="turntable__record">
            <circle r="39" fill={paint('label')} stroke="#8e6127" strokeWidth="1"/>
            <circle r="30" fill="none" stroke="#946023" strokeWidth="1.5" opacity=".8"/>
            <path d="M-16 -15 H14 M-12 -10 H8 M-9 18 H13" stroke="#79501d" strokeWidth="2" opacity=".8"/>
          </g>
        </g>
        <path d="M222 63 V52 Q224 50 226 52 V63 Q224 65 222 63Z" fill={paint('metal')} stroke="#5f503a" strokeWidth=".7"/>
        <ellipse cx="224" cy="52" rx="2" ry="1" fill="#f8e9c8"/>
        <ellipse cx="569" cy="48" rx="27" ry="9" fill="#512d16" opacity=".6"/>
        <path d="M547 40 V48 Q568 60 590 48 V40Z" fill={paint('rim')} stroke="#554331"/>
        <ellipse cx="568" cy="40" rx="21" ry="8" fill={paint('metal')} stroke="#71614d"/>
        <path d="M561 39 V28 Q568 24 575 28 V40 Q568 44 561 39Z" fill={paint('metal')} stroke="#5d4c39"/>
        <ellipse cx="568" cy="28" rx="7" ry="3" fill="#d7c8a9" stroke="#796447"/>
        <g transform="translate(568 29) scale(1 .27)">
        <g className="turntable__arm">
        <g transform="scale(1 3.703704) translate(-568 -29)">
        <path d="M568 31 Q552 29 535 34 L418 51 Q393 58 380 71 L361 82" fill="none" stroke="#3e3326" strokeWidth="7" strokeLinecap="round"/>
        <path d="M568 29 Q552 27 535 32 L418 49 Q393 56 380 69 L361 80" fill="none" stroke={paint('metal')} strokeWidth="5" strokeLinecap="round"/>
        <path d="M556 28 Q545 28 534 31 L419 47 Q397 53 382 65" fill="none" stroke="#f4e5c9" strokeWidth="1.2"/>
        <path d="M362 75 l17 -9 5 7 -17 10Z" fill="#34312a" stroke="#1c1914" strokeWidth="1"/>
        <path d="M362 78 l8 4 -5 5 -8 -4Z" fill="#a48148"/>
        <path d="M358 83 l3 5 3 -2" fill="none" stroke="#44362a" strokeWidth="1.4"/>
        </g>
        </g>
        </g>
        <ellipse cx="56" cy="134" rx="18" ry="11" fill="#492511" opacity=".65"/>
        <path d="M38 129 V138 Q54 149 71 138 V129Z" fill={paint('metal')} stroke="#4c3826"/>
        <ellipse cx="54.5" cy="129" rx="16.5" ry="8" fill={paint('rim')} stroke="#544330"/>
        <ellipse cx="54.5" cy="127" rx="13" ry="6" fill={paint('metal')} stroke="#6b5840"/>
        <path d="M54 123 l2 3" stroke="#423322" strokeWidth="1.5"/>
        {Array.from({ length: 12 }, (_, n) => <path key={n} d={`M${41 + n * 2.3} 134 v4`} stroke="#d9c8a9" strokeWidth=".7" opacity=".55"/>)}
        <rect x="405" y="94" width="253" height="64" rx="5" fill="#452712" stroke="#e0a466" strokeWidth="1"/>
        <rect x="409" y="98" width="245" height="57" rx="3" fill="#10140f" stroke="#1c180f" strokeWidth="1.5"/>
      </svg>
      <div className="turntable__display">
        {listeningStatus || <SpotifyDisplay />}
      </div>
    </div>
  );
}
