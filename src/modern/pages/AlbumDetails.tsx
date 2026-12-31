import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MY_ALBUMS } from '../../albums';
import appleMusicIcon from '../../assets/streaming/apple-music.svg';
import spotifyIcon from '../../assets/streaming/spotify.svg';
import youtubeMusicIcon from '../../assets/streaming/youtube-music.svg';
import { Rating } from '../../components/Rating';
import RelatedAlbums, { type RelatedAlbumsPosition } from '../components/RelatedAlbums';
import { getAlbumCoverPath, getSpotifyAlbumUrl } from '../../lib/album-assets';
import { getAlbumCoverHue } from '../../lib/album-cover-color';
import { normalizeYouTubeMusicAlbumUrl } from '../../lib/catalog-validation';
import type { Album } from '../../types';
import './album-details.css';

export interface AlbumDetailPosition {
  relatedAlbums: Album[];
  carousel: RelatedAlbumsPosition;
}

interface AlbumDetailsProps {
  onBack?: () => void;
  backLabel?: string;
  position?: AlbumDetailPosition;
  savePosition: (position: AlbumDetailPosition) => void;
}

function AlbumRecommendations({ album, position, savePosition }: {
  album: Album;
  position?: AlbumDetailPosition;
  savePosition: AlbumDetailsProps['savePosition'];
}) {
  const [related] = useState(() => {
    if (position) return position.relatedAlbums;
    const candidates = MY_ALBUMS.filter(candidate => candidate.genre === album.genre && candidate.slug !== album.slug);
    const count = Math.min(3, candidates.length);
    for (let index = 0; index < count; index++) {
      const pick = index + Math.floor(Math.random() * (candidates.length - index));
      [candidates[index], candidates[pick]] = [candidates[pick], candidates[index]];
    }
    return candidates.slice(0, count);
  });

  return (
    <RelatedAlbums
      albums={related}
      position={position?.carousel}
      onOpen={carousel => savePosition({ relatedAlbums: related, carousel })}
    />
  );
}

export default function AlbumDetails({ onBack, backLabel = 'Back to collection', position, savePosition }: AlbumDetailsProps) {
  const { albumId } = useParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const [coverTone, setCoverTone] = useState<{ source: string; hue: number }>();
  const album = MY_ALBUMS.find(item => item.slug === albumId);
  const legacyAlbum = albumId && /^\d+$/.test(albumId)
    ? MY_ALBUMS.find(item => item.legacy_rank === Number(albumId))
    : undefined;

  useLayoutEffect(() => {
    if (position || !heading.current) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current.focus({ preventScroll: true });
  }, [albumId, position]);

  if (legacyAlbum) {
    return <Navigate to={`/album/${legacyAlbum.slug}`} replace />;
  }

  const backIcon = <ArrowLeft aria-hidden="true" size={20} />;
  const backControl = onBack ? (
    <button type="button" className="site-back album-page__back" aria-label={backLabel} title={backLabel} onClick={onBack}>
      {backIcon}
    </button>
  ) : (
    <Link to="/" className="site-back album-page__back" aria-label={backLabel} title={backLabel}>{backIcon}</Link>
  );

  if (!album) {
    return (
      <main className="site-container site-subpage album-page" id="main-content" tabIndex={-1}>
        {backControl}
        <div className="album-page__missing">
          <h1 ref={heading} tabIndex={-1} className="album-page__title">Album not found</h1>
          <p>This album is missing from the collection.</p>
        </div>
      </main>
    );
  }

  const coverSource = `${import.meta.env.BASE_URL}${getAlbumCoverPath(album.image)}`;
  const coverHue = coverTone?.source === coverSource ? coverTone.hue : undefined;
  const artworkStyle = {
    '--album-cover': `url(${JSON.stringify(coverSource)})`,
    '--album-title-dark': coverHue === undefined ? undefined : `hsl(${coverHue} 68% 79%)`,
    '--album-title-light': coverHue === undefined ? undefined : `hsl(${coverHue} 61% 25%)`,
  } as CSSProperties;
  const youtubeAlbumUrl = normalizeYouTubeMusicAlbumUrl(album.youtube_music_url ?? '');
  const youtubeQuery = new URLSearchParams({ q: `${album.album} ${album.artist}` });
  const listeningLinks = [
    { url: album.spotify_id && getSpotifyAlbumUrl(album.spotify_id), label: 'Listen on Spotify', icon: spotifyIcon },
    { url: album.apple_url, label: 'Listen on Apple Music', icon: appleMusicIcon },
    {
      url: youtubeAlbumUrl ?? `https://music.youtube.com/search?${youtubeQuery}`,
      label: youtubeAlbumUrl ? 'Listen on YouTube Music' : 'Find on YouTube Music',
      icon: youtubeMusicIcon,
    },
  ];

  return (
    <main className="album-page album-page--artwork" id="main-content" tabIndex={-1} style={artworkStyle}>
      <div className="site-container album-page__layout">
        {backControl}
        <div className="album-page__hero">
          <header className="album-page__heading">
            <p className="album-page__artist">{album.artist}</p>
            <h1 ref={heading} tabIndex={-1} className="album-page__title">{album.album}</h1>

            <div className="album-page__listen" role="group" aria-label="Listen to the album">
              {listeningLinks.map(({ url, label, icon }) => url && (
                <a
                  key={label}
                  className="site-action album-page__platform"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                >
                  <img src={icon} alt="" width={26} height={26} />
                </a>
              ))}
            </div>

            <div className="album-page__context">
              <p className="album-page__metadata">
                <span>{album.year}</span>
                <span aria-hidden="true">·</span>
                <span>{album.genre}</span>
              </p>
              <Rating rating={album.rating} size={15} className="album-page__rating" />
            </div>
          </header>

          <div className="album-page__cover">
            <img
              src={coverSource}
              alt={`${album.album} album cover`}
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onLoad={event => {
                const hue = getAlbumCoverHue(event.currentTarget);
                if (hue !== undefined) setCoverTone({ source: coverSource, hue });
              }}
            />
          </div>
        </div>

        <div className="album-page__body">
          <section className="album-page__notes" aria-labelledby="album-summary">
            <h2 id="album-summary">Album notes</h2>
            <div className="album-page__copy">
              <ReactMarkdown>{album.summary}</ReactMarkdown>
            </div>
          </section>
        </div>
        {album.spotify_id && (
          <section className="album-page__preview" aria-labelledby="album-preview">
            <h2 id="album-preview">Spotify preview</h2>
            <div className="album-page__player">
              <iframe
                key={album.spotify_id}
                title={`${album.album} on Spotify`}
                src={`https://open.spotify.com/embed/album/${album.spotify_id}?utm_source=generator&theme=0`}
                width="100%"
                height={640}
                allowFullScreen
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            </div>
          </section>
        )}
        <AlbumRecommendations key={album.slug} album={album} position={position} savePosition={savePosition} />
      </div>
    </main>
  );
}
