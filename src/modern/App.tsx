import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { Disc3 } from 'lucide-react';
import { DesignSwitch } from '../DesignSwitch';
import { ThemeToggle } from '../components/ThemeToggle';
import type { AlbumDetailPosition } from './pages/AlbumDetails';
import Collection from './pages/Collection';
import { Playlists } from './pages/Playlists';
import type { CollectionView } from '../types';
import './public-app.css';

const Router = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter;
const AlbumDetails = lazy(() => import('./pages/AlbumDetails'));
const AlbumAdmin = import.meta.env.DEV || import.meta.env.VITE_ALBUM_ADMIN_ENABLED === 'true'
  ? lazy(() => import('../pages/AlbumAdmin'))
  : null;
const spotifyEndpoint = import.meta.env.VITE_SPOTIFY_STATUS_URL
  || (import.meta.env.DEV ? `${import.meta.env.BASE_URL}api/now-playing` : '');
const NowPlaying = spotifyEndpoint ? lazy(() => import('./components/NowPlaying')) : null;

type Theme = 'light' | 'dark';
type ThemeProps = { theme: Theme; toggleTheme: () => void };

function SiteFooter({ showManagerLink }: { showManagerLink: boolean }) {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <p>Curated by <a href="https://x.com/clnsdzy" target="_blank" rel="noopener noreferrer">Collins</a></p>
        {showManagerLink && <Link to="/admin">Manage collection</Link>}
        <DesignSwitch />
      </div>
    </footer>
  );
}

function SiteLayout({ theme, toggleTheme, collectionView }: ThemeProps & { collectionView?: CollectionView }) {
  const { pathname, state } = useLocation();
  const inManager = pathname === '/admin';
  const inAlbum = useMatch('/album/:albumId') !== null;
  const collectionReturn = inAlbum ? collectionView : undefined;
  const collectionTarget = collectionReturn ? { pathname: '/', search: collectionReturn.search } : '/';
  const collectionState = collectionReturn ? { collectionReturn } : undefined;

  return (
    <div className="public-app">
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
          <Link
            className="site-wordmark"
            to={collectionTarget}
            state={collectionState}
            aria-label="My Fav Albums, collection"
          >
            <span className="site-mark"><Disc3 aria-hidden="true" size={18} strokeWidth={1.6} /></span>
            <span className="site-wordmark-label">My Fav Albums</span>
          </Link>
          {inAlbum && state?.fromRelatedAlbum === true && (
            <Link className="site-collection-shortcut" to={collectionTarget} state={collectionState}>
              Collection
            </Link>
          )}
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>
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
  const navigate = useNavigate();
  const collectionPositions = useRef(new Map<string, CollectionView>());
  const lastAlbums = useRef<CollectionView | undefined>(undefined);
  const playlistScroll = useRef(0);
  const albumPositions = useRef(new Map<string, AlbumDetailPosition>());
  const albumEntryKey = location.key === 'default'
    ? window.history.state?.albumPositionKey as string | undefined
    : location.key;
  const collectionReturn = location.state?.collectionReturn as CollectionView | undefined;
  const collectionPosition = collectionPositions.current.get(location.key) ?? collectionReturn;
  const fromCollection = location.state?.fromCollection === true;
  const fromRelatedAlbum = location.state?.fromRelatedAlbum === true;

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
        />
      )}>
        <Route index element={(
          <Collection
            onSwitch={view => { lastAlbums.current = view; }}
            scrollPosition={collectionPosition?.position ?? 0}
            focusedAlbumSlug={collectionPosition?.slug}
            initialFiltersOpen={collectionPosition?.filtersOpen}
            saveScrollPosition={(position, slug, filtersOpen) => {
              const snapshot = { search: location.search, position, slug, filtersOpen };
              collectionPositions.current.set(location.key, snapshot);
              return snapshot;
            }}
            listeningStatus={NowPlaying && <Suspense fallback={null}><NowPlaying endpoint={spotifyEndpoint} /></Suspense>}
          />
        )} />
        <Route path="/playlists/:id?" element={<Playlists albums={lastAlbums.current} scroll={playlistScroll} />} />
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
