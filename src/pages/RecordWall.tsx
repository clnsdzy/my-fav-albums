import { useLayoutEffect, useMemo, useRef, type MouseEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAlbumThumbnailPath } from '../lib/album-assets';
import { wallAlbums } from '../lib/record-wall';
import { captureSleeve, playSleeve } from '../lib/sleeve-motion';
import type { CollectionView } from '../types';
import { StudioConsole } from '../components/StudioConsole';

export default function RecordWall({ seed, position, savePosition, onBrowse, listeningStatus }: {
  seed: string;
  position?: CollectionView;
  savePosition: (position: number, slug: string) => CollectionView;
  onBrowse: (event: MouseEvent<HTMLAnchorElement>) => void;
  listeningStatus: ReactNode;
}) {
  const navigate = useNavigate();
  const initialPosition = useRef(position);
  const albums = useMemo(() => wallAlbums(seed), [seed]);

  useLayoutEffect(() => {
    const saved = initialPosition.current;
    window.scrollTo({ top: saved?.position ?? 0, behavior: 'instant' });
    if (saved?.focusWallCrate) {
      const crate = document.getElementById('wall-crate-link');
      crate?.focus({ preventScroll: true });
      const bounds = crate?.getBoundingClientRect();
      if (bounds && (bounds.top < 0 || bounds.bottom > window.innerHeight)) {
        crate?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    }
    else if (saved?.focusWallAll) document.getElementById('wall-all-link')?.focus({ preventScroll: true });
    else if (saved?.slug) {
      const sleeve = document.getElementById(`collection-album-${saved.slug}`);
      sleeve?.focus({ preventScroll: true });
    }
  }, []);

  useLayoutEffect(() => {
    const slug = initialPosition.current?.slug;
    if (!slug) return;
    const image = document.querySelector<HTMLImageElement>(`#collection-album-${CSS.escape(slug)} img`);
    return playSleeve(slug, 'album-to-wall', image, document.getElementById('main-content'));
  }, []);

  function openAlbum(event: MouseEvent<HTMLAnchorElement>, slug: string) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    captureSleeve(slug, 'wall-to-album', event.currentTarget.querySelector('img'));
    navigate(`/album/${slug}`, { state: { fromCollection: true, collectionReturn: savePosition(window.scrollY, slug) } });
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <div className="site-container wall-main">
        <h1 className="sr-only">My Fav Albums</h1>
        <ul className="record-wall" aria-label="Record wall">
          {albums.map((album, index) => (
            <li className="record-ledge" key={album.slug}>
              <Link className="record-sleeve" id={`collection-album-${album.slug}`} to={`/album/${album.slug}`}
                aria-label={`${album.album} by ${album.artist}`} onClick={event => openAlbum(event, album.slug)}>
                <img src={`${import.meta.env.BASE_URL}${getAlbumThumbnailPath(album.image)}`} alt="" width={480} height={480}
                  loading={index < 4 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined}
                  decoding={index === 0 ? 'auto' : 'async'} />
              </Link>
              <span className="oak-ledge" aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
      <StudioConsole onBrowse={onBrowse} listeningStatus={listeningStatus} />
    </main>
  );
}
