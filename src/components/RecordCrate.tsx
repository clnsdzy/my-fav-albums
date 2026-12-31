import { useId, useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import oakGrain from '../assets/oak-grain.svg';
import { getAlbumThumbnailPath } from '../lib/album-assets';
import type { Album, CollectionView } from '../types';
import './record-crate.css';

interface RecordCrateProps {
  albums: Album[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
  onOpen: (slug: string) => CollectionView;
}

function CrateFront() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="record-crate__front-art" viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-oak`} x2="0" y2="1">
          <stop stopColor="var(--crate-face-light)" />
          <stop offset=".3" stopColor="var(--crate-face-mid)" />
          <stop offset=".8" stopColor="var(--crate-face-dark)" />
          <stop offset="1" stopColor="var(--crate-face-edge)" />
        </linearGradient>
        <clipPath id={`${id}-face`}><path d="M12 28H788V111H12z" /></clipPath>
      </defs>
      <path d="M4 19L25 3H775L796 19 788 32H12Z" fill="var(--crate-face-light)" />
      <path d="M4 19H796L788 32H12Z" fill="var(--crate-face-edge)" />
      <path d="M12 28H788V111H12z" fill={`url(#${id}-oak)`} />
      <image href={oakGrain} x="12" y="28" width="776" height="83" preserveAspectRatio="none"
        clipPath={`url(#${id}-face)`} opacity=".48" />
      <path d="M12 28H788M12 108H788" fill="none" stroke="var(--crate-face-highlight)" strokeWidth="2" />
      <g fill="var(--crate-face-edge)" stroke="var(--crate-face-highlight)" strokeWidth="1">
        {[0, 1, 2].map(i => (
          <path key={i} d={`M12 ${36 + i * 24}l20 -2 -3 14 -17 3z M768 ${34 + i * 24}l20 2v15l-17 -3z`} />
        ))}
      </g>
      <path d="M4 19L12 28V111L4 103Z M788 28L796 19V103L788 111Z" fill="var(--crate-face-edge)" />
    </svg>
  );
}

export function RecordCrate({ albums, selectedSlug, onSelect, onOpen }: RecordCrateProps) {
  const instructionsId = useId();
  const navigate = useNavigate();
  const currentLink = useRef<HTMLAnchorElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const previous = useRef<Map<string, { rect: DOMRect; angle: number }> | null>(null);
  const animations = useRef<Animation[]>([]);
  const focusCurrent = useRef(false);
  const gesture = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const suppressClick = useRef(false);
  const index = Math.max(0, albums.findIndex(album => album.slug === selectedSlug));
  const current = albums[index];

  function stopAnimations() {
    animations.current.forEach(animation => animation.cancel());
    animations.current = [];
  }

  function captureStack() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
    const positions = new Map<string, { rect: DOMRect; angle: number }>();
    scene.current?.querySelectorAll<HTMLElement>('[data-crate-slug]').forEach(element => {
      positions.set(element.dataset.crateSlug!, {
        rect: element.getBoundingClientRect(),
        angle: Number(element.dataset.offset ?? 0) * 6,
      });
    });
    previous.current = positions;
    stopAnimations();
  }

  useLayoutEffect(() => {
    const positions = previous.current;
    previous.current = null;
    if (!positions) return;
    scene.current?.querySelectorAll<HTMLElement>('[data-crate-slug]').forEach(element => {
      const from = positions.get(element.dataset.crateSlug!);
      if (!from) {
        animations.current.push(element.animate([
          { scale: '.94', opacity: .35 },
          { scale: '1', opacity: 1 },
        ], { duration: 360, easing: 'cubic-bezier(.22, .8, .24, 1)' }));
        return;
      }
      const to = element.getBoundingClientRect();
      if (!to.width || !to.height || !from.rect.width || !from.rect.height) return;
      const x = from.rect.left + from.rect.width / 2 - to.left - to.width / 2;
      const y = from.rect.top + from.rect.height / 2 - to.top - to.height / 2;
      const angle = from.angle - Number(element.dataset.offset ?? 0) * 6;
      const scale = from.rect.width / to.width;
      animations.current.push(element.animate([
        { translate: `${x}px ${y}px`, rotate: `${angle}deg`, scale: String(scale), opacity: .85 },
        { translate: '0px 0px', rotate: '0deg', scale: '1', opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.22, .8, .24, 1)' }));
    });
  }, [selectedSlug]);

  useLayoutEffect(() => {
    window.addEventListener('resize', stopAnimations);
    return () => {
      window.removeEventListener('resize', stopAnimations);
      stopAnimations();
    };
  }, []);

  useLayoutEffect(() => {
    if (focusCurrent.current) {
      focusCurrent.current = false;
      currentLink.current?.focus({ preventScroll: true });
    }
  }, [selectedSlug]);

  if (!current) return null;

  function step(direction: number, focus = false) {
    if (albums.length < 2) return;
    const next = albums[(index + direction + albums.length) % albums.length];
    captureStack();
    focusCurrent.current = focus;
    onSelect(next.slug);
  }

  function select(slug: string) {
    captureStack();
    focusCurrent.current = true;
    onSelect(slug);
  }

  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    navigate(`/album/${current.slug}`, { state: { fromCollection: true, collectionReturn: onOpen(current.slug) } });
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (event.pointerType === 'touch' && event.isPrimary) {
      gesture.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
    }
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.pointer !== event.pointerId) return;
    gesture.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      suppressClick.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }

  const neighbors: { album: Album; offset: number }[] = [];
  const seen = new Set([current.slug]);
  for (const offset of [-1, 1, -2, 2, -3, 3]) {
    const album = albums[(index + offset + albums.length * 3) % albums.length];
    if (album && !seen.has(album.slug)) {
      seen.add(album.slug);
      neighbors.push({ album, offset });
    }
  }

  return (
    <section className="record-crate" aria-label="Browse records in the crate"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (albums.length < 2) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const sideFocused = (event.target as HTMLElement).classList.contains('record-crate__side');
        step(event.key === 'ArrowLeft' ? -1 : 1, sideFocused);
      }}>
      <span id={instructionsId} className="sr-only">Use the left and right arrow keys to browse records.</span>
      <div ref={scene} className="record-crate__scene" onPointerDown={begin} onPointerUp={end}
        onPointerCancel={() => { gesture.current = null; }}
        onClickCapture={event => {
          if (suppressClick.current && event.detail !== 0) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick.current = false;
          }
        }}>
        {neighbors.map(({ album, offset }) => (
          <button key={album.slug} type="button" className="record-crate__sleeve record-crate__side"
            data-offset={offset}
            data-crate-slug={album.slug}
            style={{ '--offset': offset, '--angle': `${offset * 6}deg`, '--scale': 1 - Math.abs(offset) * .075,
              '--layer': 5 - Math.abs(offset) } as CSSProperties}
            onClick={() => select(album.slug)} aria-label={`Select ${album.album} by ${album.artist}`}>
            <img src={`${import.meta.env.BASE_URL}${getAlbumThumbnailPath(album.image)}`}
              alt="" draggable={false} />
          </button>
        ))}
        <Link ref={currentLink} id="crate-current" className="record-crate__sleeve record-crate__current"
          data-crate-slug={current.slug} data-offset={0}
          to={`/album/${current.slug}`} onClick={open}
          aria-describedby={albums.length > 1 ? instructionsId : undefined}
          aria-label={`Open ${current.album} by ${current.artist}`}>
          <img src={`${import.meta.env.BASE_URL}${getAlbumThumbnailPath(current.image)}`}
            alt="" draggable={false} />
        </Link>
        <div className="record-crate__front">
          <CrateFront />
          <div className="record-crate__label" aria-live="polite" aria-atomic="true">
            <span className="record-crate__index">{index + 1} / {albums.length}</span>
            <strong>{current.album}</strong>
            <span className="record-crate__artist">{current.artist}</span>
          </div>
          <button type="button" className="record-crate__previous" aria-label="Previous record"
            disabled={albums.length < 2} onClick={() => step(-1)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="record-crate__next" aria-label="Next record"
            disabled={albums.length < 2} onClick={() => step(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}
