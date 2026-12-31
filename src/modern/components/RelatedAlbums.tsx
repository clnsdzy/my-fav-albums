import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type UIEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getAlbumThumbnailPath } from '../../lib/album-assets';
import type { Album, CollectionView } from '../../types';
import '../../components/related-albums.css';

export type RelatedAlbumsPosition = {
  sectionTop: number;
  scrollLeft: number;
  viewportWidth: number;
  listWidth: number;
  activeIndex: number;
  openedAlbumSlug: string;
};

function scrollToAlbum(list: HTMLUListElement, index: number, behavior: ScrollBehavior) {
  const card = list.children[index];
  if (!card) return;

  const inset = Number.parseFloat(getComputedStyle(list).scrollPaddingLeft) || 0;
  const offset = card.getBoundingClientRect().left - list.getBoundingClientRect().left - inset;
  list.scrollTo({ left: list.scrollLeft + offset, behavior });
}

function getActiveAlbumIndex(list: HTMLUListElement) {
  if (list.scrollWidth <= list.clientWidth) return 0;

  const center = list.getBoundingClientRect().left + list.clientWidth / 2;
  let closest = Infinity;
  let activeIndex = 0;

  Array.from(list.children).forEach((card, index) => {
    const { left, width } = card.getBoundingClientRect();
    const distance = Math.abs(left + width / 2 - center);
    if (distance < closest) {
      closest = distance;
      activeIndex = index;
    }
  });

  return activeIndex;
}

export default function RelatedAlbums({ albums, position, onOpen }: {
  albums: Album[];
  position?: RelatedAlbumsPosition;
  onOpen?: (position: RelatedAlbumsPosition) => void;
}) {
  const collectionReturn = useLocation().state?.collectionReturn as CollectionView | undefined;
  const listId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(position?.activeIndex ?? 0);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const list = listRef.current;
    if (!position || !section || !list) return;

    if (window.innerWidth === position.viewportWidth && list.clientWidth === position.listWidth) {
      list.scrollTo({ left: position.scrollLeft, behavior: 'instant' });
    } else {
      scrollToAlbum(list, Math.min(position.activeIndex, list.children.length - 1), 'instant');
    }

    setActiveIndex(getActiveAlbumIndex(list));
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top - position.sectionTop,
      behavior: 'instant',
    });

    const openedCard = Array.from(list.querySelectorAll<HTMLAnchorElement>('[data-album-slug]'))
      .find(card => card.dataset.albumSlug === position.openedAlbumSlug);
    openedCard?.focus({ preventScroll: true });
  }, [position]);

  if (albums.length === 0) return null;

  function goToAlbum(index: number) {
    const list = listRef.current;
    if (!list) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    scrollToAlbum(list, index, behavior);
  }

  function updateActiveAlbum({ currentTarget: list }: UIEvent<HTMLUListElement>) {
    const nextIndex = getActiveAlbumIndex(list);
    if (nextIndex !== activeIndex) setActiveIndex(nextIndex);
  }

  function rememberAlbum(event: MouseEvent<HTMLAnchorElement>, slug: string, index: number) {
    if (!onOpen || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const section = sectionRef.current;
    const list = listRef.current;
    if (!section || !list) return;

    onOpen({
      sectionTop: section.getBoundingClientRect().top,
      scrollLeft: list.scrollLeft,
      viewportWidth: window.innerWidth,
      listWidth: list.clientWidth,
      activeIndex: list.scrollWidth > list.clientWidth ? getActiveAlbumIndex(list) : index,
      openedAlbumSlug: slug,
    });
  }

  return (
    <section ref={sectionRef} className="related-albums" aria-labelledby="related-albums-title">
      <h2 id="related-albums-title">Related albums</h2>
      <ul
        id={listId}
        ref={listRef}
        className="related-albums__list"
        role="list"
        onScroll={albums.length > 1 ? updateActiveAlbum : undefined}
      >
        {albums.map((album, index) => (
          <li key={album.slug}>
            <Link
              to={`/album/${album.slug}`}
              className="related-albums__card"
              data-album-slug={album.slug}
              state={{ fromRelatedAlbum: true, collectionReturn }}
              onClick={event => rememberAlbum(event, album.slug, index)}
            >
              <img
                className="related-albums__cover"
                src={`${import.meta.env.BASE_URL}${getAlbumThumbnailPath(album.image)}`}
                alt=""
                width={480}
                height={480}
                loading="lazy"
                decoding="async"
              />
              <span className="related-albums__title">{album.album}</span>
              <span className="related-albums__artist">{album.artist}</span>
            </Link>
          </li>
        ))}
      </ul>
      {albums.length > 1 && (
        <div className="related-albums__dots" role="group" aria-label="Choose a related album card">
          {albums.map((album, index) => (
            <button
              key={album.slug}
              type="button"
              className="related-albums__dot"
              aria-label={`Show ${album.album} by ${album.artist}`}
              aria-controls={listId}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => goToAlbum(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
