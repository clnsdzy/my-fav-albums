type SleeveSnapshot = {
  slug: string;
  direction: 'wall-to-album' | 'album-to-wall';
  rect: DOMRect;
  src: string;
  time: number;
};

let pending: SleeveSnapshot | undefined;
let stopCurrent: (() => void) | undefined;

function motionAllowed() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof Element.prototype.animate === 'function';
}

function visible(rect: DOMRect) {
  return rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0
    && rect.left < window.innerWidth && rect.top < window.innerHeight;
}

export function isWallDestination() {
  const url = import.meta.env.BASE_URL === '/'
    ? new URL(window.location.href)
    : new URL(window.location.hash.slice(1) || '/', window.location.origin);
  const params = url.searchParams;
  return url.pathname === '/' && params.get('view') !== 'all'
    && !['genre', 'year', 'rating', 'sort', 'q'].some(key => params.has(key));
}

export function captureSleeve(slug: string, direction: SleeveSnapshot['direction'], image: HTMLImageElement | null) {
  if (!motionAllowed() || !image?.complete || !image.naturalWidth) return;
  const rect = image.getBoundingClientRect();
  if (!visible(rect)) return;
  pending = { slug, direction, rect, src: image.currentSrc || image.src, time: performance.now() };
  return pending;
}

export function discardSleeve(snapshot: ReturnType<typeof captureSleeve>) {
  if (snapshot && pending === snapshot) pending = undefined;
}

export function playSleeve(slug: string, direction: SleeveSnapshot['direction'], image: HTMLImageElement | null, scene: HTMLElement | null) {
  let cancel: (() => void) | undefined;
  const frame = requestAnimationFrame(() => {
    const source = pending;
    if (!source || source.slug !== slug || source.direction !== direction) return;
    pending = undefined;
    if (!motionAllowed() || !image || performance.now() - source.time > 10000) return;
    const target = image.getBoundingClientRect();
    if (!visible(target)) return;
    stopCurrent?.();
    const clone = document.createElement('img');
    clone.src = source.src;
    clone.alt = '';
    clone.setAttribute('aria-hidden', 'true');
    Object.assign(clone.style, {
      position: 'fixed', pointerEvents: 'none', zIndex: '1000',
      left: `${source.rect.left}px`, top: `${source.rect.top}px`,
      width: `${source.rect.width}px`, height: `${source.rect.height}px`,
      objectFit: 'cover', transformOrigin: 'top left',
      boxShadow: '0 8px 22px #1c110b66',
    });
    document.body.appendChild(clone);
    const destination = image.closest<HTMLElement>('.album-vinyl') ?? image;
    const link = image.closest('.record-sleeve');
    link?.classList.add('is-returning');
    const previousOpacity = destination.style.opacity;
    destination.style.opacity = '0';
    const duration = 420;
    const easing = 'cubic-bezier(.23, 1, .32, 1)';
    const flight = clone.animate([
      { transform: 'translate(0, 0) scale(1, 1)' },
      { transform: `translate(${target.left - source.rect.left}px, ${target.top - source.rect.top}px) scale(${target.width / source.rect.width}, ${target.height / source.rect.height})` },
    ], { duration, easing, fill: 'forwards' });
    const dissolve = scene?.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 300, easing });
    let finished = false;
    cancel = () => {
      if (finished) return;
      finished = true;
      flight.cancel();
      dissolve?.cancel();
      clone.remove();
      destination.style.opacity = previousOpacity;
      link?.classList.remove('is-returning');
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('scroll', cancel);
      window.removeEventListener('resize', cancel);
      window.removeEventListener('pointerdown', cancel);
      if (stopCurrent === cancel) stopCurrent = undefined;
    };
    stopCurrent = cancel;
    window.addEventListener('keydown', cancel);
    window.addEventListener('scroll', cancel, { passive: true });
    window.addEventListener('resize', cancel);
    window.addEventListener('pointerdown', cancel);
    flight.onfinish = cancel;
  });
  return () => { cancelAnimationFrame(frame); cancel?.(); };
}
