import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useMatch, useNavigate, useNavigationType } from 'react-router-dom';
import { Archive, ArrowLeft, ArrowRight, Disc3, Shuffle } from 'lucide-react';
import { DesignSwitch } from './DesignSwitch';
import { ThemeToggle } from './components/ThemeToggle';
import { StudioLamp } from './components/StudioLamp';
import { SpotifyDisplay } from './components/SpotifyDisplay';
import { StudioRoom } from './components/StudioRoom';
import type { AlbumDetailPosition } from './pages/AlbumDetails';
import Collection from './pages/Collection';
import RecordWall from './pages/RecordWall';
import { shuffleWallSeed, wallSeed } from './lib/record-wall';
import { MY_ALBUMS } from './albums';
import { Playlists } from './pages/Playlists';
import type { CollectionView } from './types';
import './public-app.css';
import './studio.css';
import './studio-room.css';
import './record-wall.css';

const Router = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter;
const AlbumDetails = lazy(() => import('./pages/AlbumDetails'));
const AlbumAdmin = import.meta.env.DEV || import.meta.env.VITE_ALBUM_ADMIN_ENABLED === 'true'
  ? lazy(() => import('./pages/AlbumAdmin'))
  : null;
const spotifyEndpoint = import.meta.env.VITE_SPOTIFY_STATUS_URL
  || (import.meta.env.DEV ? `${import.meta.env.BASE_URL}api/now-playing` : '');
const NowPlaying = spotifyEndpoint ? lazy(() => import('./components/NowPlaying')) : null;
const rankedAlbums = [...MY_ALBUMS].sort((a, b) => a.rank - b.rank);

type Theme = 'light' | 'dark';
type ThemeProps = { theme: Theme; toggleTheme: () => void };

function SiteFooter({ showManagerLink }: { showManagerLink: boolean }) {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <p>Curated by <a href="https://x.com/clnsdzy" target="_blank" rel="noopener noreferrer">Collins</a></p>
        <DesignSwitch />
        {showManagerLink && <Link to="/admin">Manage collection</Link>}
      </div>
    </footer>
  );
}

function isRecordWall(pathname: string, search: string) {
  const params = new URLSearchParams(search);
  return pathname === '/' && params.get('view') !== 'all'
    && !['genre', 'year', 'rating', 'sort', 'q'].some(key => params.has(key));
}

function SiteLayout({ theme, toggleTheme, collectionView, onShuffle, onAll, shuffleCount }: ThemeProps & {
  collectionView?: CollectionView; onShuffle: () => void; onAll: () => void; shuffleCount: number;
}) {
  const { state, pathname, search } = useLocation();
  const onWall = isRecordWall(pathname, search);
  const inManager = useMatch('/admin') !== null;
  const albumMatch = useMatch('/album/:albumId');
  const inAlbum = albumMatch !== null;
  const albumId = albumMatch?.params.albumId;
  const albumIndex = rankedAlbums.findIndex(album => album.slug === albumId || (albumId && /^\d+$/.test(albumId) && album.legacy_rank === Number(albumId)));
  const previousAlbum = albumIndex < 0 ? undefined : rankedAlbums[(albumIndex + rankedAlbums.length - 1) % rankedAlbums.length];
  const nextAlbum = albumIndex < 0 ? undefined : rankedAlbums[(albumIndex + 1) % rankedAlbums.length];
  const collectionReturn = inAlbum ? collectionView : undefined;
  const collectionTarget = collectionReturn ? { pathname: '/', search: collectionReturn.search } : '/';
  const collectionState = collectionReturn ? { collectionReturn } : undefined;
  const wallReturn = (state?.wallReturn as CollectionView | undefined) ?? collectionView?.wallReturn
    ?? (collectionReturn?.wallSeed ? collectionReturn : undefined);

  return (
    <div className={inManager ? 'public-app' : `public-app studio${onWall ? ' studio--wall' : ''}`}>
      {!inManager && <StudioRoom />}
      <a
        href="#main-content"
        className="site-skip-link"
        onClick={event => {
          const main = document.getElementById('main-content');
          if (main) {
            event.preventDefault();
            main.focus();
          }
        }}
      >
        Skip to content
      </a>
      <header className={inAlbum ? 'site-header site-header--album' : 'site-header'}>
        <div className="site-container site-header-inner">
          {(inManager || (pathname !== '/' && !inAlbum)) && <Link
            className="site-wordmark"
            to={collectionReturn ? collectionTarget : wallReturn ? { pathname: '/', search: wallReturn.search } : '/'}
            state={collectionReturn ? collectionState : wallReturn ? { collectionReturn: wallReturn } : undefined}
            aria-label="My Fav Albums, collection"
          >
            <span className="site-mark">
              {inManager && <Disc3 aria-hidden="true" size={18} strokeWidth={1.6} />}
            </span>
            <span className="site-wordmark-label">My Fav Albums</span>
          </Link>}
          {onWall && <nav className="wall-actions" aria-label="Record wall actions">
            <button type="button" className="wall-shuffle" onClick={onShuffle} aria-label="Shuffle records" title="Shuffle records">
              <Shuffle aria-hidden="true" size={16} />
            </button>
            <Link className="wall-all" id="wall-all-link" aria-label={`All ${MY_ALBUMS.length} albums`} title="All albums" to="/?view=all" state={{ focusCollection: true }} onClick={event => {
              if (event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
                event.preventDefault(); onAll();
              }
            }}>
              <Archive aria-hidden="true" size={16} />
            </Link>
            <span className="sr-only" role="status" aria-live="polite">{shuffleCount ? `Wall shuffled ${shuffleCount} ${shuffleCount === 1 ? 'time' : 'times'}` : ''}</span>
          </nav>}
          {previousAlbum && nextAlbum && <nav className="album-siblings" aria-label="Browse albums by rank">
            <Link to={`/album/${previousAlbum.slug}`} replace state={state}
              aria-label={`Previous album: ${previousAlbum.album} by ${previousAlbum.artist}`}>
              <ArrowLeft size={20} aria-hidden="true" /> Previous
            </Link>
            <Link to={`/album/${nextAlbum.slug}`} replace state={state}
              aria-label={`Next album: ${nextAlbum.album} by ${nextAlbum.artist}`}>
              Next <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </nav>}
          {inManager && <ThemeToggle theme={theme} toggleTheme={toggleTheme} />}
        </div>
        {!inManager && <StudioLamp theme={theme} toggleTheme={toggleTheme} />}
      </header>
      <Suspense fallback={<main id="main-content" tabIndex={-1} className="site-container site-loading" role="status">{inManager ? 'Loading album manager…' : 'Loading album…'}</main>}>
        <Outlet />
      </Suspense>
      <SiteFooter showManagerLink={Boolean(AlbumAdmin) && !inManager} />
    </div>
  );
}

function SiteRoutes({ theme, toggleTheme }: ThemeProps) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [shuffleCount, setShuffleCount] = useState(0);
  const navigate = useNavigate();
  const [collectionPositions] = useState(() => new Map<string, CollectionView>(
    isRecordWall(location.pathname, location.search)
      ? [[location.key, { search: location.search, position: 0, slug: '', filtersOpen: false, wallSeed: wallSeed() }]] : [],
  ));
  const lastAlbums = useRef<CollectionView | undefined>(undefined);
  const playlistScroll = useRef(0);
  const albumPositions = useRef(new Map<string, AlbumDetailPosition>());
  const albumEntryKey = location.key === 'default'
    ? window.history.state?.albumPositionKey as string | undefined
    : location.key;
  const collectionReturn = location.state?.collectionReturn as CollectionView | undefined;
  const wallReturn = (location.state?.wallReturn as CollectionView | undefined) ?? collectionReturn?.wallReturn;
  const onWall = isRecordWall(location.pathname, location.search);
  const collectionPosition = collectionPositions.get(location.key) ?? collectionReturn;
  const seed = onWall ? collectionPosition?.wallSeed ?? wallSeed() : '';
  const fromCollection = location.state?.fromCollection === true;
  const fromRelatedAlbum = location.state?.fromRelatedAlbum === true;

  function savePosition(position: number, slug: string, filtersOpen = false, options?: Pick<CollectionView, 'wallSeed' | 'focusWallAll' | 'focusWallCrate' | 'selectedSlug' | 'focusTarget'>) {
    const snapshot: CollectionView = { search: location.search, position, slug, filtersOpen,
      ...(!onWall && wallReturn ? { wallReturn } : {}), ...options };
    collectionPositions.set(location.key, snapshot);
    return snapshot;
  }

  function browseAll(from: 'all' | 'crate') {
    const snapshot = savePosition(window.scrollY, '', false, { wallSeed: seed,
      ...(from === 'all' ? { focusWallAll: true } : { focusWallCrate: true }) });
    navigate('/?view=all', { state: { focusCollection: true, wallReturn: snapshot } });
  }

  // The album and collection routes place focus and restore their own scroll position.
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  function saveAlbumPosition(position: AlbumDetailPosition) {
    let key = albumEntryKey;
    if (key === undefined) {
      // The router can reuse its default key for newly opened hash URLs.
      key = `album-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
      window.history.replaceState({ ...window.history.state, albumPositionKey: key }, '');
    }
    albumPositions.current.set(key, position);
  }

  return (
    <Routes>
      <Route element={(
        <SiteLayout
          theme={theme}
          toggleTheme={toggleTheme}
          collectionView={collectionReturn}
          onShuffle={() => { savePosition(0, '', false, { wallSeed: shuffleWallSeed() }); setShuffleCount(count => count + 1); }}
          onAll={() => browseAll('all')}
          shuffleCount={shuffleCount}
        />
      )}>
        <Route index element={(
          onWall ? <RecordWall seed={seed} position={collectionPosition}
            onBrowse={event => { event.preventDefault(); browseAll('crate'); }}
            listeningStatus={NowPlaying && <Suspense fallback={<SpotifyDisplay />}><NowPlaying endpoint={spotifyEndpoint} consoleMode /></Suspense>}
            savePosition={(position, slug) => savePosition(position, slug, false, { wallSeed: seed })} /> : <Collection
            onSwitch={view => { lastAlbums.current = view; }}
            scrollPosition={collectionPosition?.position ?? 0}
            focusedAlbumSlug={collectionPosition?.slug}
            initialFiltersOpen={collectionPosition?.filtersOpen}
            selectedSlug={collectionPosition?.selectedSlug}
            focusTarget={collectionPosition?.focusTarget}
            wallReturn={wallReturn}
            focusHeading={navigationType === 'PUSH' && location.state?.focusCollection === true}
            saveScrollPosition={(position, slug, filtersOpen, options) => savePosition(position, slug, filtersOpen, options)}
            listeningStatus={NowPlaying && <Suspense fallback={null}><NowPlaying endpoint={spotifyEndpoint} /></Suspense>}
          />
        )} />
        <Route path="/playlists/:id?" element={<Playlists albums={collectionReturn ?? lastAlbums.current} scroll={playlistScroll} />} />
        <Route
          path="/album/:albumId"
          element={(
            <AlbumDetails
              key={`${location.key}:${location.pathname}`}
              onBack={fromCollection || fromRelatedAlbum ? () => navigate(-1) : undefined}
              backLabel={fromRelatedAlbum ? 'Back to previous album' : undefined}
              position={albumEntryKey === undefined ? undefined : albumPositions.current.get(albumEntryKey)}
              savePosition={saveAlbumPosition}
            />
          )}
        />
        {AlbumAdmin && <Route path="/admin" element={<AlbumAdmin />} />}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch { /* Storage may be unavailable. */ }
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    try { localStorage.setItem('theme', theme); } catch { /* Storage may be unavailable. */ }
  }, [theme]);

  return (
    <Router>
      <SiteRoutes theme={theme} toggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
    </Router>
  );
}
