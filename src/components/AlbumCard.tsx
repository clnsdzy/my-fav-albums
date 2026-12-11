import type { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Album, CollectionView } from '../types';
import { getAlbumThumbnailPath } from '../lib/album-assets';

interface AlbumCardProps {
  album: Album;
  prioritizeCover: boolean;
  onOpen: (slug: string) => CollectionView;
}

export function AlbumCard({ album, prioritizeCover, onOpen }: AlbumCardProps) {
  const navigate = useNavigate();
  const albumPath = `/album/${album.slug}`;

  function openAlbum(event: MouseEvent<HTMLAnchorElement>) {
    if (!event.defaultPrevented && event.button === 0 && !event.altKey && !event.ctrlKey
      && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      navigate(albumPath, { state: { fromCollection: true, collectionReturn: onOpen(album.slug) } });
    }
  }

  return (
    <Link
      className="collection-card"
      id={`collection-album-${album.slug}`}
      to={albumPath}
      onClick={openAlbum}
    >
      <span className="collection-card-cover">
        <img
          src={`${import.meta.env.BASE_URL}${getAlbumThumbnailPath(album.image)}`}
          alt=""
          width={480}
          height={480}
          loading={prioritizeCover ? 'eager' : 'lazy'}
          fetchPriority={prioritizeCover ? 'high' : undefined}
          decoding="async"
        />
      </span>
      <span className="collection-card-caption">
        <span className="collection-card-title">{album.album}</span>
        <span className="collection-card-artist">{album.artist}</span>
        <span className="collection-card-rank">
          <span className="sr-only">Rank </span>{String(album.rank).padStart(2, '0')}
        </span>
      </span>
    </Link>
  );
}
