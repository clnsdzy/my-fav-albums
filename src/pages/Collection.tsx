import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, LayoutGrid, ListMusic, Search, SlidersHorizontal } from 'lucide-react';
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import { MY_ALBUMS } from '../albums';
import { AlbumCard } from '../components/AlbumCard';
import { RecordCrate } from '../components/RecordCrate';
import type { Album, CollectionView } from '../types';
import './collection.css';
import './collection-crate.css';

type FilterName = 'genre' | 'year' | 'rating';
type SelectionName = FilterName | 'sort' | 'q' | 'grid';
type Option = { value: string; label: string };
const filters: { name: FilterName; label: string; options: Option[] }[] = [
  { name: 'genre', label: 'Genre', options: [{ value: '', label: 'All genres' }, ...[...new Set(MY_ALBUMS.map(a => a.genre))].sort().map(value => ({ value, label: value }))] },
  { name: 'year', label: 'Year', options: [{ value: '', label: 'All years' }, ...[...new Set(MY_ALBUMS.map(a => a.year))].sort((a, b) => b - a).map(year => ({ value: String(year), label: String(year) }))] },
  { name: 'rating', label: 'Rating', options: [{ value: '', label: 'All ratings' }, ...[...new Set(MY_ALBUMS.map(a => a.rating))].sort((a, b) => b - a).map(rating => ({ value: String(rating), label: `${rating} ${rating === 1 ? 'star' : 'stars'}` }))] },
];
const sorts: (Option & { compare: (a: Album, b: Album) => number })[] = [
  { value: '', label: 'Rank', compare: (a, b) => a.rank - b.rank },
  { value: 'year', label: 'Newest', compare: (a, b) => b.year - a.year },
  { value: 'rating', label: 'Top rated', compare: (a, b) => b.rating - a.rating },
  { value: 'album', label: 'Album A–Z', compare: (a, b) => a.album.localeCompare(b.album) },
  { value: 'artist', label: 'Artist A–Z', compare: (a, b) => a.artist.localeCompare(b.artist) },
];

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
}

interface CollectionProps {
  onSwitch: (view: CollectionView) => void;
  listeningStatus?: ReactNode;
  scrollPosition: number;
  focusedAlbumSlug?: string;
  initialFiltersOpen?: boolean;
  focusHeading?: boolean;
  selectedSlug?: string;
  focusTarget?: CollectionView['focusTarget'];
  wallReturn?: CollectionView;
  saveScrollPosition: (position: number, slug: string, filtersOpen: boolean,
    options?: Pick<CollectionView, 'selectedSlug' | 'focusTarget'>) => CollectionView;
}

export default function Collection({ onSwitch, listeningStatus, scrollPosition, focusedAlbumSlug,
  initialFiltersOpen, focusHeading = false, selectedSlug, focusTarget, wallReturn, saveScrollPosition }: CollectionProps) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const [filtersOpen, setFiltersOpen] = useState(initialFiltersOpen ?? false);
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [searchOpen, setSearchOpen] = useState(() => Boolean(params.get('q')));
  const gridOpen = params.get('grid') === '1';
  const searchToggle = useRef<HTMLButtonElement>(null);
  const focusSearch = useRef(false);
  const latestParams = useRef(new URLSearchParams(params));
  const pendingParams = useRef<string | null>(null);
  const [selection, setSelection] = useState(selectedSlug ?? '');
  const searchInput = useRef<HTMLInputElement>(null);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const initial = useRef({ scrollPosition, focusedAlbumSlug, focusTarget, focusHeading });
  const values = Object.fromEntries(filters.map(({ name, options }) => [name, options.some(o => o.value === params.get(name)) ? params.get(name) ?? '' : ''])) as Record<FilterName, string>;
  const sort = sorts.find(option => option.value === params.get('sort')) ?? sorts[0];
  const albums = useMemo(() => {
    const needle = normalize(query);
    return MY_ALBUMS.filter(album => (!values.genre || album.genre === values.genre)
      && (!values.year || album.year === Number(values.year)) && (!values.rating || album.rating === Number(values.rating))
      && (!needle || normalize(album.album).includes(needle) || normalize(album.artist).includes(needle)))
      .sort((a, b) => sort.compare(a, b) || a.rank - b.rank);
  }, [query, values.genre, values.year, values.rating, sort]);
  const selected = albums.some(album => album.slug === selection) ? selection : albums[0]?.slug ?? '';
  const isFiltered = Boolean(normalize(query) || values.genre || values.year || values.rating);
  const hasChanges = Boolean(query || values.genre || values.year || values.rating || sort.value);

  useLayoutEffect(() => {
    if (searchOpen && focusSearch.current) {
      focusSearch.current = false;
      searchInput.current?.focus();
    }
  }, [searchOpen]);

  useLayoutEffect(() => {
    if (navigationType !== 'REPLACE' || pendingParams.current === null || pendingParams.current === params.toString()) {
      latestParams.current = new URLSearchParams(params);
      pendingParams.current = null;
      if (navigationType !== 'REPLACE') setQuery(params.get('q') ?? '');
    }
  }, [location.key, location.search, navigationType]);

  useLayoutEffect(() => {
    const saved = initial.current;
    window.scrollTo({ top: saved.scrollPosition, behavior: 'instant' });
    const target = saved.focusHeading ? 'main-content' : saved.focusTarget
      ?? (saved.focusedAlbumSlug ? `collection-album-${saved.focusedAlbumSlug}` : selectedSlug ? 'crate-playlists-link' : '');
    const element = target ? document.getElementById(target) : null;
    element?.focus({ preventScroll: true });
    if (element && (target.startsWith('collection-album-') || target === 'crate-current' || target === 'crate-playlists-link')) {
      const bounds = element.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, []);

  function change(name: SelectionName, value: string) {
    const next = new URLSearchParams(latestParams.current);
    next.set('view', 'all');
    if (value) next.set(name, value); else next.delete(name);
    latestParams.current = next;
    pendingParams.current = next.toString();
    setParams(next, { replace: true, preventScrollReset: true, state: location.state });
  }

  function reset() {
    const next = new URLSearchParams(latestParams.current);
    next.set('view', 'all');
    for (const key of ['q', 'genre', 'year', 'rating', 'sort']) next.delete(key);
    setQuery('');
    latestParams.current = next;
    pendingParams.current = next.toString();
    setParams(next, { replace: true, preventScrollReset: true, state: location.state });
    if (searchOpen) searchInput.current?.focus();
    else if (filtersOpen) filterToggle.current?.focus();
    else searchToggle.current?.focus();
  }

  function save(slug: string, focus?: CollectionView['focusTarget']) {
    return saveScrollPosition(window.scrollY, slug, filtersOpen, { selectedSlug: selected, focusTarget: focus });
  }

  function closeFiltersOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && filtersOpen) {
      event.preventDefault();
      setFiltersOpen(false);
      filterToggle.current?.focus();
    }
  }

  function closeSearchOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && searchOpen) {
      event.preventDefault();
      setSearchOpen(false);
      searchToggle.current?.focus();
    }
  }

  return <main className="site-container collection-page crate-page" id="main-content" tabIndex={-1}>
    <nav className="crate-navigation" aria-label="Collection navigation">
      <Link id="wall-back-link" to={wallReturn ? { pathname: '/', search: wallReturn.search } : '/'}
        aria-label="Back to wall" title="Back to wall"
        state={wallReturn ? { collectionReturn: wallReturn } : undefined} onClick={event => {
          if (event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) save('', 'wall-back-link');
        }}><ArrowLeft size={20} aria-hidden="true" /></Link>
      <div className="crate-actions">
      <button type="button" ref={searchToggle} aria-label="Search" title="Search" aria-expanded={searchOpen}
        aria-controls="crate-search-panel" data-active={Boolean(query)} onKeyDown={closeSearchOnEscape}
        onClick={() => { focusSearch.current = !searchOpen; setSearchOpen(open => !open); }}>
        <Search size={20} aria-hidden="true" />
      </button>
      <button type="button" className="crate-filter-button" ref={filterToggle} aria-label="Filter and sort" title="Filter and sort"
        aria-expanded={filtersOpen} aria-controls="crate-filters" onKeyDown={closeFiltersOnEscape}
        data-active={Boolean(values.genre || values.year || values.rating || sort.value)}
        onClick={() => setFiltersOpen(open => !open)}><SlidersHorizontal size={20} aria-hidden="true" /></button>
      </div>
    </nav>
    <div className="crate-heading sr-only">
      <h1 id="collection-heading" tabIndex={-1}>Record crate</h1>
      <p role="status" aria-live="polite">{albums.length} {albums.length === 1 ? 'record' : 'records'}</p>
    </div>
    <div className="crate-tools" id="crate-search-panel" hidden={!searchOpen} onKeyDown={closeSearchOnEscape}>
      <label className="crate-search"><Search size={19} aria-hidden="true" />
        <span className="sr-only">Search albums or artists</span>
        <input ref={searchInput} type="search" placeholder="Search albums or artists" value={query} onChange={event => {
          setQuery(event.target.value); change('q', event.target.value);
        }} />
      </label>
      <button type="button" className="crate-reset" disabled={!hasChanges} onClick={reset}>Reset</button>
    </div>
    <div id="crate-filters" className="crate-filters" hidden={!filtersOpen} onKeyDown={closeFiltersOnEscape}>
      {[...filters, { name: 'sort' as const, label: 'Sort by', options: sorts }].map(({ name, label, options }) => <label key={name}>
        <span>{label}</span><span className="crate-select"><select value={name === 'sort' ? sort.value : values[name]} onChange={event => change(name, event.target.value)}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select><ChevronDown size={15} aria-hidden="true" /></span>
      </label>)}
      <div className="crate-secondary">
        <Link id="crate-playlists-link" to="/playlists" onClick={event => {
          if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          const snapshot = save('');
          onSwitch(snapshot);
          navigate('/playlists', { state: { collectionReturn: snapshot } });
        }}><ListMusic size={18} aria-hidden="true" /> Playlists</Link>
        <button type="button" aria-expanded={gridOpen} aria-controls="crate-results"
          onClick={() => change('grid', gridOpen ? '' : '1')}><LayoutGrid size={18} aria-hidden="true" /> All records grid</button>
        <button type="button" className="crate-reset" disabled={!hasChanges} onClick={reset}>Reset filters</button>
      </div>
    </div>
    {albums.length ? <>
      <RecordCrate albums={albums} selectedSlug={selected} onSelect={setSelection} onOpen={slug => save(slug, 'crate-current')} />
      <section id="crate-results" className="crate-results" aria-label="Matching records" hidden={!gridOpen}>
        <h2>{isFiltered ? 'Matching records' : 'All records'}</h2>
        {gridOpen && <ul className="collection-grid" role="list">{albums.map((album, index) => <li key={album.slug}>
          <AlbumCard album={album} prioritizeCover={index === 0} onOpen={slug => save(slug)} />
        </li>)}</ul>}
      </section>
    </> : <div className="crate-empty"><p>No records match your search and filters.</p><button type="button" onClick={reset}>Reset search and filters</button></div>}
    {listeningStatus && <div className="crate-listening">{listeningStatus}</div>}
  </main>;
}
