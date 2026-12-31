import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MY_ALBUMS } from '../albums';
import appleMusicIcon from '../assets/streaming/apple-music.svg';
import spotifyIcon from '../assets/streaming/spotify.svg';
import youtubeMusicIcon from '../assets/streaming/youtube-music.svg';
import { ListeningDesk } from '../components/ListeningDesk';
import type { PlaybackState } from '../components/SpotifyAlbumPlayer';
import RelatedAlbums, { type RelatedAlbumsPosition } from '../components/RelatedAlbums';
import { getAlbumCoverPath, getSpotifyAlbumUrl } from '../lib/album-assets';
import { getAlbumCoverHue } from '../lib/album-cover-color';
import { appleAlbumUrlPattern, normalizeYouTubeMusicAlbumUrl, spotifyIdPattern } from '../lib/catalog-validation';
import { captureSleeve, discardSleeve, isWallDestination, playSleeve } from '../lib/sleeve-motion';
import type { Album, CollectionView } from '../types';
import './album-details.css';

export interface AlbumDetailPosition {
  relatedAlbums: Album[];
  carousel: RelatedAlbumsPosition;
  sleevePulled?: boolean;
  deskExpanded?: boolean;
  noteExpanded?: boolean;
}

interface AlbumDetailsProps {
  onBack?: () => void;
  backLabel?: string;
  position?: AlbumDetailPosition;
  savePosition: (position: AlbumDetailPosition) => void;
}

function AlbumRecommendations({ album, position, savePosition }: {
  album: Album; position?: AlbumDetailPosition; savePosition: AlbumDetailsProps['savePosition'];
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
  return <RelatedAlbums albums={related} position={position?.carousel}
    onOpen={carousel => savePosition({ relatedAlbums: related, carousel })} />;
}

function AlbumSleeve({ album, pulled, playback, onToggle, onHue }: {
  album: Album; pulled: boolean; playback: PlaybackState; onToggle: () => void; onHue: (hue?: number) => void;
}) {
  const cover = `${import.meta.env.BASE_URL}${getAlbumCoverPath(album.image)}`;
  const onDeck = playback !== 'idle';
  const inUse = playback === 'playing' || playback === 'buffering';
  return <button type="button" className="album-vinyl" data-pulled={!onDeck && pulled}
    disabled={inUse} aria-pressed={onDeck ? undefined : pulled}
    aria-label={inUse ? `${album.album} is on the turntable` : playback === 'paused'
      ? `Return ${album.album} to its sleeve` : `Vinyl sleeve for ${album.album}`} onClick={onToggle}>
    <span className="album-vinyl__disc" aria-hidden="true" hidden={onDeck}>
      <span className="album-vinyl__label"><span>{album.artist}</span><i /></span>
    </span>
    <span className="album-vinyl__sleeve">
      <img src={cover} alt="" fetchPriority="high" referrerPolicy="no-referrer"
        onLoad={event => onHue(getAlbumCoverHue(event.currentTarget))} />
    </span>
  </button>;
}

export default function AlbumDetails({ onBack, backLabel, position, savePosition }: AlbumDetailsProps) {
  const { albumId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const lastSleeve = useRef<ReturnType<typeof captureSleeve>>(undefined);
  const [sleevePulled, setSleevePulled] = useState(position?.sleevePulled ?? false);
  const [playback, setPlayback] = useState<PlaybackState>('idle');
  const [hue, setHue] = useState<number>();
  const [deskExpanded, setDeskExpanded] = useState(position?.deskExpanded ?? false);
  const [noteExpanded, setNoteExpanded] = useState(position?.noteExpanded ?? false);
  const album = MY_ALBUMS.find(item => item.slug === albumId);
  const legacy = albumId && /^\d+$/.test(albumId) ? MY_ALBUMS.find(item => item.legacy_rank === Number(albumId)) : undefined;
  const origin = location.state?.collectionReturn as CollectionView | undefined;
  const backText = backLabel ?? (origin?.wallSeed ? 'Back to wall' : onBack ? 'Back to collection' : 'Back to wall');

  useLayoutEffect(() => {
    if (position || !heading.current) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const target = heading.current.getBoundingClientRect().bottom > window.innerHeight - 8
      ? document.getElementById('main-content') : heading.current;
    target?.focus({ preventScroll: true });
  }, [albumId, position]);

  useLayoutEffect(() => {
    discardSleeve(lastSleeve.current);
    const main = heading.current?.closest('main');
    const image = main?.querySelector<HTMLImageElement>('.album-vinyl__sleeve img') ?? null;
    if (!album || !origin?.wallSeed) return;
    const stop = playSleeve(album.slug, 'wall-to-album', image, main ?? null);
    return () => {
      stop();
      if (isWallDestination()) lastSleeve.current = captureSleeve(album.slug, 'album-to-wall', image);
    };
  }, [album?.slug, origin?.wallSeed]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return;
      event.preventDefault();
      if (onBack) onBack(); else navigate('/', { replace: true });
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onBack, navigate]);

  if (legacy) return <Navigate to={`/album/${legacy.slug}`} replace state={location.state} />;
  const back = onBack
    ? <button type="button" className="album-page__back" onClick={onBack}><ArrowLeft size={19} aria-hidden="true" /> {backText}</button>
    : <Link className="album-page__back" to="/"><ArrowLeft size={19} aria-hidden="true" /> Back to wall</Link>;

  if (!album) return <main className="album-page" id="main-content" tabIndex={-1}>
    <div className="site-container album-page__inner">{back}
      <h1 ref={heading} tabIndex={-1}>Album not found</h1><p>This album is missing from the collection.</p>
    </div>
  </main>;

  const youtube = normalizeYouTubeMusicAlbumUrl(album.youtube_music_url ?? '');
  const query = new URLSearchParams({ q: `${album.album} ${album.artist}` });
  const links = [
    { url: spotifyIdPattern.test(album.spotify_id) ? getSpotifyAlbumUrl(album.spotify_id) : undefined, label: 'Listen on Spotify', icon: spotifyIcon },
    { url: appleAlbumUrlPattern.test(album.apple_url) ? album.apple_url : undefined, label: 'Listen on Apple Music', icon: appleMusicIcon },
    { url: youtube ?? `https://music.youtube.com/search?${query}`, label: youtube ? 'Listen on YouTube Music' : 'Find on YouTube Music', icon: youtubeMusicIcon },
  ];
  const longNote = album.summary.length > 110;
  const firstSentence = album.summary.match(/^.*?[.!?](?:\s|$)/s)?.[0].trim();
  const excerpt = firstSentence && firstSentence.length <= 110 ? firstSentence
    : `${album.summary.slice(0, 105).replace(/\s+\S*$/, '')}…`;

  return <main className="album-page album-page--desk" id="main-content" tabIndex={-1}
    style={{ '--vinyl-label': hue === undefined ? '#c59b4f' : `hsl(${hue} 55% 55%)` } as CSSProperties}>
    <section className="album-page__stage" aria-label="Album details">
      <div className="site-container album-page__inner">
        {back}
        <div className="album-page__hero">
          <AlbumSleeve album={album} pulled={sleevePulled} playback={playback} onHue={setHue}
            onToggle={() => {
              if (playback === 'paused') setPlayback('idle');
              setSleevePulled(playback === 'paused' ? false : !sleevePulled);
            }} />
          <div className="album-page__information">
            <header>
              <p className="album-page__artist">{album.artist}</p>
              <h1 className="album-page__title" ref={heading} tabIndex={-1}>{album.album}</h1>
              <p className="album-page__metadata"><span>{album.year}</span><span aria-hidden="true">·</span><span>{album.genre}</span></p>
              <span className="sr-only">Rating {album.rating} out of 5</span>
              <div className="album-page__listen" role="group" aria-label="Listen to the album">
                {links.map(({ url, label, icon }) => url && <a key={label} className={`album-page__platform${icon === spotifyIcon ? ' album-page__platform--spotify' : ''}`} href={url}
                  target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><img src={icon} alt="" width={27} height={27}/></a>)}
              </div>
            </header>
            <section className="album-page__notes" aria-labelledby="album-summary">
              <h2 id="album-summary" className="sr-only">Album notes</h2>
              <div className="album-page__copy" id="album-note-copy"><ReactMarkdown>{longNote && !noteExpanded ? excerpt : album.summary}</ReactMarkdown></div>
              {longNote && <button type="button" className="album-page__note-toggle" aria-expanded={noteExpanded}
                aria-controls="album-note-copy" onClick={() => setNoteExpanded(open => !open)}>{noteExpanded ? 'Show less' : 'Read full note'}</button>}
            </section>
          </div>
        </div>
      </div>
    </section>
    <div className="site-container album-page__related"><AlbumRecommendations key={album.slug} album={album}
      position={position} savePosition={next => savePosition({ ...next, sleevePulled, deskExpanded, noteExpanded })} /></div>
    <ListeningDesk album={album} playback={playback} setPlayback={setPlayback}
      initialExpanded={deskExpanded} onExpandedChange={setDeskExpanded} />
  </main>;
}
