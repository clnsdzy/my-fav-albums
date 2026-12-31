import { MY_ALBUMS } from '../albums';

function localDay() {
  const date = new Date();
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function wallSeed() {
  const day = localDay();
  try {
    const saved = sessionStorage.getItem('record-wall-shuffle');
    if (saved?.startsWith(`${day}:`)) return saved;
  } catch { /* Storage may be unavailable. */ }
  return `${day}:daily`;
}

export function shuffleWallSeed() {
  const seed = `${localDay()}:${Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')}`;
  try { sessionStorage.setItem('record-wall-shuffle', seed); } catch { /* Storage may be unavailable. */ }
  return seed;
}

export function wallAlbums(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const albums = [...new Map(MY_ALBUMS.map(album => [album.slug, album])).values()];
  for (let index = 0; index < Math.min(16, albums.length); index++) {
    const pick = index + Math.floor(random() * (albums.length - index));
    [albums[index], albums[pick]] = [albums[pick], albums[index]];
  }
  return albums.slice(0, 16);
}
