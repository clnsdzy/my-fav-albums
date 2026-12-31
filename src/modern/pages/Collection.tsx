import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { MY_ALBUMS } from '../../albums';
import { AlbumCard } from '../../components/AlbumCard';
import type { Album, CollectionView } from '../../types';
import './collection.css';
import { CollectionSwitch } from './Playlists';

type FilterName = 'genre' | 'year' | 'rating';
type SelectionName = FilterName | 'sort';
type SelectOption = { value: string; label: string };

const genres = [...new Set(MY_ALBUMS.map(album => album.genre))].sort();
const years = [...new Set(MY_ALBUMS.map(album => album.year))].sort((a, b) => b - a);
const ratings = [...new Set(MY_ALBUMS.map(album => album.rating))].sort((a, b) => b - a);
const filters: { name: FilterName; label: string; options: SelectOption[] }[] = [
  {
    name: 'genre',
    label: 'Genre',
    options: [{ value: '', label: 'All genres' }, ...genres.map(genre => ({ value: genre, label: genre }))],
  },
  {
    name: 'year',
    label: 'Year',
    options: [{ value: '', label: 'All years' }, ...years.map(year => ({ value: String(year), label: String(year) }))],
  },
  {
    name: 'rating',
    label: 'Rating',
    options: [
      { value: '', label: 'All ratings' },
      ...ratings.map(rating => ({ value: String(rating), label: rating === 1 ? '1 star' : `${rating} stars` })),
    ],
  },
];

const sortOptions: (SelectOption & { compare: (a: Album, b: Album) => number })[] = [
  { value: '', label: 'Rank', compare: (a, b) => a.rank - b.rank },
  { value: 'year', label: 'Newest', compare: (a, b) => b.year - a.year },
  { value: 'rating', label: 'Top rated', compare: (a, b) => b.rating - a.rating },
  { value: 'album', label: 'Album A–Z', compare: (a, b) => a.album.localeCompare(b.album) },
];

function readFilter(searchParams: URLSearchParams, name: FilterName) {
  const value = searchParams.get(name);
  return filters.find(filter => filter.name === name)?.options.find(option => option.value === value)?.value ?? '';
}

function CollectionSelect({ label, selected, options, onChange }: {
  label: string;
  selected: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="collection-select">
      <span className="collection-select-label">{label}</span>
      <span className="collection-select-input">
        <select
          className="site-filter"
          value={selected}
          data-active={selected !== ''}
          onChange={event => onChange(event.target.value)}
        >
          {options.map(option => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" size={15} strokeWidth={1.65} />
      </span>
    </label>
  );
}

interface CollectionProps {
  onSwitch: (view: CollectionView) => void;
  listeningStatus?: ReactNode;
  scrollPosition: number;
  focusedAlbumSlug?: string;
  initialFiltersOpen?: boolean;
  saveScrollPosition: (position: number, slug: string, filtersOpen: boolean) => CollectionView;
}

export default function Collection({
  onSwitch,
  listeningStatus,
  scrollPosition,
  focusedAlbumSlug,
  initialFiltersOpen = false,
  saveScrollPosition,
}: CollectionProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(initialFiltersOpen);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const filterControls = useRef<HTMLDivElement>(null);
  const initialPosition = useRef({ scrollPosition, focusedAlbumSlug });
  const genre = readFilter(searchParams, 'genre');
  const year = readFilter(searchParams, 'year');
  const rating = readFilter(searchParams, 'rating');
  const sort = sortOptions.find(option => option.value === searchParams.get('sort')) ?? sortOptions[0];
  const hasFilters = Boolean(genre || year || rating);
  const hasSelections = hasFilters || Boolean(sort.value);
  const values = { genre, year, rating };

  useLayoutEffect(() => {
    const { scrollPosition, focusedAlbumSlug } = initialPosition.current;
    if (focusedAlbumSlug) {
      document.getElementById(`collection-album-${focusedAlbumSlug}`)?.focus({ preventScroll: true });
    }
    window.scrollTo({ top: scrollPosition, behavior: 'instant' });
  }, []);

  const albums = useMemo(() => MY_ALBUMS
    .filter(album => (!genre || album.genre === genre)
      && (!year || album.year === Number(year))
      && (!rating || album.rating === Number(rating)))
    .sort(sort.compare), [genre, year, rating, sort]);

  function changeSelection(name: SelectionName, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(name, value);
    } else {
      next.delete(name);
    }
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }

  function clearFilters() {
    const next = new URLSearchParams(searchParams);
    filters.forEach(({ name }) => next.delete(name));
    filterControls.current?.querySelector('select')?.focus({ preventScroll: true });
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <main className="site-container collection-page" id="main-content" tabIndex={-1}>
      <CollectionSwitch onLeave={() => onSwitch(saveScrollPosition(window.scrollY, '', filtersOpen))} />
      <div className="collection-intro">
        <div className="collection-intro-copy">
          <h1>My Top Albums</h1>
          <p>The records I keep coming back to.</p>
        </div>
        {listeningStatus && <div className="collection-listening">{listeningStatus}</div>}
      </div>

      <div
        className="collection-toolbar"
        onKeyDown={event => {
          if (event.key !== 'Escape' || !filtersOpen) return;
          event.preventDefault();
          setFiltersOpen(false);
          filterToggle.current?.focus();
        }}
      >
        <button
          className="site-filter collection-filter-toggle"
          type="button"
          ref={filterToggle}
          aria-label="Filter and sort albums"
          aria-expanded={filtersOpen}
          aria-controls="collection-filter-controls"
          aria-describedby={hasSelections ? 'collection-filter-status' : undefined}
          data-active={filtersOpen || hasSelections}
          title="Filter and sort albums"
          onClick={() => setFiltersOpen(open => !open)}
        >
          <SlidersHorizontal aria-hidden="true" size={19} strokeWidth={1.65} />
          {hasSelections && <span id="collection-filter-status" className="sr-only">Custom filters or sort are active</span>}
        </button>
        <div
          className="collection-filter-controls"
          id="collection-filter-controls"
          ref={filterControls}
          hidden={!filtersOpen}
          role="group"
          aria-label="Album filters and sorting"
        >
          {filters.map(({ name, label, options }) => (
            <CollectionSelect
              key={name}
              label={label}
              selected={values[name]}
              options={options}
              onChange={value => changeSelection(name, value)}
            />
          ))}
          <CollectionSelect
            label="Sort by"
            selected={sort.value}
            options={sortOptions}
            onChange={value => changeSelection('sort', value)}
          />
          {hasFilters && <button className="collection-clear" type="button" onClick={clearFilters}>Clear filters</button>}
        </div>
      </div>

      {albums.length > 0 ? (
        <ul className="collection-grid" aria-label="Album collection" role="list">
          {albums.map((album, index) => (
            <li key={album.slug}>
              <AlbumCard
                album={album}
                prioritizeCover={index === 0}
                onOpen={slug => saveScrollPosition(window.scrollY, slug, filtersOpen)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="collection-empty">No albums match these filters.</p>
      )}
    </main>
  );
}
