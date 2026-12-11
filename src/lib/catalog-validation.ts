export const albumSlugPattern = /^(?!\d+$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const spotifyIdPattern = /^[a-zA-Z0-9]{22}$/;
export const appleAlbumUrlPattern = /^https:\/\/music\.apple\.com\/[a-z]{2}\/album\/[^/?#\s]+\/\d+$/;

const youtubeMusicOrigin = 'https://music.youtube.com';

export function normalizeYouTubeMusicAlbumUrl(value: string): string | undefined {
  const share = /^https:\/\/music\.youtube\.com(?::443)?\/([^?#\s\\]*)(?:\?([^#]*))?(?:#.*)?$/i.exec(value.trim());
  if (!share) return;

  const [, path, query] = share;
  if (path === 'playlist' || path === 'playlist/') {
    const ids = new URLSearchParams(query).getAll('list');
    if (ids.length === 1 && /^[a-zA-Z0-9_-]+$/.test(ids[0])) {
      return `${youtubeMusicOrigin}/playlist?list=${ids[0]}`;
    }
    return;
  }

  const browseId = /^browse\/(MPRE[a-zA-Z0-9_-]+)\/?$/.exec(path)?.[1];
  if (browseId) return `${youtubeMusicOrigin}/browse/${browseId}`;
}
