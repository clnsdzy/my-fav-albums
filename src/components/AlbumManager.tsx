import { useEffect, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { Archive, ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Ellipsis, GripVertical, History, ListOrdered, Plus, RotateCcw, Search } from 'lucide-react';
import { request } from '../lib/album-admin-api';
import { getAlbumThumbnailPath } from '../lib/album-assets';
import type { AlbumCatalog, AlbumReceipt, DeploymentStatus, ManagedAlbum } from '../lib/album-management';
import AlbumEditorForm from './AlbumEditorForm';
import AlbumVersionHistory from './AlbumVersionHistory';
import { inputClass, secondaryClass, submitClass } from './album-admin-styles';
import './album-manager.css';

const online = import.meta.env.PROD;
const base = String(import.meta.env.BASE_URL);
const repository = 'https://github.com/clnsdzy/my-fav-albums';

type Subview =
  | { kind: 'create' | 'order' }
  | { kind: 'edit' | 'history'; album: ManagedAlbum };
type View = { kind: 'list' } | Subview;

function Cover({ album }: { album: ManagedAlbum }) {
  return <img src={base + getAlbumThumbnailPath(album.image)} alt="" width={48} height={48} loading="lazy"
    className="manager-cover" />;
}

function PublishNotice({ receipt, active, noticeRef }: {
  receipt: AlbumReceipt;
  active: boolean;
  noticeRef: Ref<HTMLElement>;
}) {
  const [status, setStatus] = useState<DeploymentStatus>();
  const [paused, setPaused] = useState(false);
  const [check, setCheck] = useState(0);
  const { commit, slug } = receipt;

  useEffect(() => {
    if (!commit) return;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    let attempts = 0;

    async function poll() {
      try {
        const state = await request<DeploymentStatus>(`albums?deployment=${commit}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setStatus(state);
        if (state.state !== 'pending') return;
        if (++attempts < 12) timeout = setTimeout(poll, 10000);
        else setPaused(true);
      } catch {
        if (!controller.signal.aborted) setPaused(true);
      }
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [commit, check]);

  const label = status?.state === 'success' ? 'Deployed'
    : status?.state === 'failure' ? 'Deployment failed'
    : paused ? 'Check deployment status' : 'Committed · waiting for Vercel';

  return (
    <aside className="manager-notice" ref={noticeRef} tabIndex={-1}>
      <div role="status">
        <p className="manager-notice-title">{receipt.message}</p>
        {!!commit && <p className="manager-notice-detail">{label}</p>}
      </div>
      <div className="manager-notice-links">
        {commit && <a href={`${repository}/commit/${commit}`} target="_blank" rel="noreferrer">View commit</a>}
        {status?.url && <a href={status.url} target="_blank" rel="noreferrer">View deployment</a>}
        {paused && status?.state !== 'success' && status?.state !== 'failure' && (
          <button type="button" onClick={() => { setPaused(false); setCheck(count => count + 1); }}>Check again</button>
        )}
        {slug && active && (!commit || status?.state === 'success') && (
          <a href={`${base}${base === '/' ? '' : '#/'}album/${slug}`}>Open album</a>
        )}
      </div>
    </aside>
  );
}

function AlbumOrder({ albums, disabled, onCancel, onSave }: {
  albums: ManagedAlbum[];
  disabled: boolean;
  onCancel: () => void;
  onSave: (order: string[]) => void;
}) {
  const [ordered, setOrdered] = useState(albums);
  const [dragging, setDragging] = useState<string>();
  const [dropTarget, setDropTarget] = useState<string>();
  const [announcement, setAnnouncement] = useState('');
  const moveFocus = useRef<{ slug: string; action: 'position' | 'up' | 'down' } | undefined>(undefined);
  const changed = ordered.some((album, index) => album.slug !== albums[index].slug);

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    const { slug, action } = moveFocus.current;
    moveFocus.current = undefined;
    const row = document.getElementById(`manager-order-${slug}`);
    const control = row?.querySelector<HTMLElement>(`[data-order-action="${action}"]:not(:disabled)`)
      ?? row?.querySelector('input');
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [ordered]);

  function move(from: number, to: number, focus?: 'position' | 'up' | 'down') {
    const album = ordered[from];
    if (disabled || !album || !Number.isInteger(to) || to < 0 || to >= ordered.length || from === to) return;
    if (focus) moveFocus.current = { slug: album.slug, action: focus };
    setOrdered(items => {
      const next = [...items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setAnnouncement(`${album.album} moved to position ${to + 1} of ${ordered.length}.`);
  }

  function commitPosition(input: HTMLInputElement, index: number, preserveFocus = false) {
    const position = input.valueAsNumber;
    // Normalize before an Enter-triggered move can unmount the current input.
    input.value = String(index + 1);
    move(index, position - 1, preserveFocus ? 'position' : undefined);
  }

  function endDrag() {
    setDragging(undefined);
    setDropTarget(undefined);
  }

  return (
    <section className="manager-order" aria-labelledby="manager-order-title">
      <header className="manager-order-heading">
        <div>
          <h2 id="manager-order-title" tabIndex={-1}>Reorder albums</h2>
          <p>Use the arrows, or type a rank and press Enter.<span className="manager-drag-help"> You can also drag by the handle.</span></p>
        </div>
        <button type="button" className={secondaryClass} disabled={disabled} onClick={onCancel}>
          <ArrowLeft aria-hidden="true" size={16} /> Back to albums
        </button>
      </header>
      <p className="sr-only" role="status">{announcement}</p>
      <ol className="manager-order-list">
        {ordered.map((album, index) => (
          <li key={album.slug} id={`manager-order-${album.slug}`}
            className="manager-order-row" data-drop-target={dropTarget === album.slug}
            onDragOver={event => {
              if (!dragging || disabled) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setDropTarget(album.slug);
            }}
            onDrop={event => {
              if (!dragging || disabled) return;
              event.preventDefault();
              move(ordered.findIndex(item => item.slug === dragging), index);
              endDrag();
            }}>
            <span aria-hidden="true" draggable={!disabled} className="manager-order-grip"
              onDragStart={event => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', album.slug);
                setDragging(album.slug);
              }} onDragEnd={endDrag}>
              <GripVertical size={18} />
            </span>
            <div className="manager-order-album">
              <Cover album={album} />
              <div className="manager-row-copy">
                <p className="manager-album-title">{album.album}</p>
                <p className="manager-album-meta">{album.artist}</p>
              </div>
            </div>
            <div className="manager-order-controls">
              <label className="manager-order-position">
                <span aria-hidden="true">#</span>
                <input key={index} type="number" inputMode="numeric" enterKeyHint="done" min={1} max={ordered.length} defaultValue={index + 1} disabled={disabled}
                  data-order-action="position" aria-label={`Position of ${album.album}`} className={inputClass}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      commitPosition(event.currentTarget, index, true);
                    }
                  }}
                  onBlur={event => commitPosition(event.currentTarget, index)} />
              </label>
              <button type="button" className={`${secondaryClass} manager-icon-button`} data-order-action="up"
                aria-label={`Move ${album.album} up`} disabled={disabled || index === 0} onClick={() => move(index, index - 1, 'up')}>
                <ArrowUp aria-hidden="true" size={16} />
              </button>
              <button type="button" className={`${secondaryClass} manager-icon-button`} data-order-action="down"
                aria-label={`Move ${album.album} down`} disabled={disabled || index === ordered.length - 1} onClick={() => move(index, index + 1, 'down')}>
                <ArrowDown aria-hidden="true" size={16} />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div className="manager-order-footer">
        <button type="button" className={secondaryClass} disabled={disabled} onClick={onCancel}>Cancel</button>
        <button type="button" className={submitClass} disabled={disabled || !changed}
          onClick={() => onSave(ordered.map(album => album.slug))}>Save order</button>
      </div>
    </section>
  );
}

function MoreAlbumActions({ album, disabled, onHistory, onArchiveChange }: {
  album: ManagedAlbum;
  disabled: boolean;
  onHistory: (controlId: string) => void;
  onArchiveChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = `manager-more-${album.slug}`;

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <div
      className="manager-more"
      ref={container}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        className={`${secondaryClass} manager-icon-button manager-more-button`}
        id={id}
        ref={trigger}
        disabled={disabled}
        aria-label={`More actions for ${album.album}`}
        aria-expanded={open}
        aria-controls={open ? `${id}-options` : undefined}
        onClick={() => setOpen(isOpen => !isOpen)}
      >
        <Ellipsis aria-hidden="true" size={20} />
      </button>
      {open && (
        <div className="manager-more-options" id={`${id}-options`}>
          {online && (
            <button type="button" disabled={disabled} aria-label={`History of ${album.album}`} onClick={() => {
              setOpen(false);
              onHistory(id);
            }}>
              <History aria-hidden="true" size={16} /> History
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={`${album.archived ? 'Restore' : 'Archive'} ${album.album}`}
            onClick={() => {
              setOpen(false);
              onArchiveChange();
            }}
          >
            {album.archived ? <RotateCcw aria-hidden="true" size={16} /> : <Archive aria-hidden="true" size={16} />}
            {album.archived ? 'Restore' : 'Archive'}
          </button>
        </div>
      )}
    </div>
  );
}

function focusAndReveal(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export default function AlbumManager({ locking }: { locking: boolean }) {
  const [catalog, setCatalog] = useState<AlbumCatalog>();
  const [receipt, setReceipt] = useState<AlbumReceipt>();
  const [view, setView] = useState<View>({ kind: 'list' });
  const [group, setGroup] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [year, setYear] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const returnTo = useRef<{ controlId: string; scrollY: number } | undefined>(undefined);
  const subview = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const disabled = busy || locking;

  useEffect(() => {
    const controller = new AbortController();
    void request<AlbumCatalog>('albums', { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setCatalog(result);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'The collection could not be loaded.');
    });
    return () => controller.abort();
  }, [loadAttempt]);

  useLayoutEffect(() => {
    if (view.kind !== 'list') {
      focusAndReveal(subview.current?.querySelector('h2') ?? null);
    } else if (returnTo.current) {
      const { controlId, scrollY } = returnTo.current;
      returnTo.current = undefined;
      document.getElementById(controlId)?.focus({ preventScroll: true });
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    }
  }, [view.kind]);

  useLayoutEffect(() => {
    if (receipt) focusAndReveal(notice.current);
  }, [receipt]);

  useLayoutEffect(() => {
    if (error) focusAndReveal(alert.current);
  }, [error]);

  function open(next: Subview, controlId: string) {
    returnTo.current = { controlId, scrollY: window.scrollY };
    setError('');
    setView(next);
  }

  function back() {
    setError('');
    setView({ kind: 'list' });
  }

  async function save(data: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const result = await request<AlbumReceipt & { catalog: AlbumCatalog }>('albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      returnTo.current = undefined;
      setCatalog(result.catalog);
      setReceipt(result);
      setView({ kind: 'list' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The change could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  function reload() {
    back();
    setCatalog(undefined);
    setLoadAttempt(count => count + 1);
  }

  if (!catalog) return error ? (
    <div ref={alert} tabIndex={-1} className="manager-notice manager-error">
      <p role="alert">{error}</p>
      <button type="button" className={secondaryClass} onClick={reload}>Retry loading albums</button>
    </div>
  ) : <p role="status" className="manager-loading">Loading albums…</p>;

  const active = catalog.albums.filter(album => !album.archived).sort((a, b) => a.rank - b.rank);
  const archived = catalog.albums.filter(album => album.archived).sort((a, b) => a.album.localeCompare(b.album));
  const genres = [...new Set(catalog.albums.map(album => album.genre))].sort();
  const years = [...new Set(catalog.albums.map(album => album.year))].sort((a, b) => b - a);
  const query = search.trim().toLocaleLowerCase();
  const visible = (group === 'active' ? active : archived).filter(album =>
    (!query || `${album.album} ${album.artist}`.toLocaleLowerCase().includes(query))
    && (!genre || album.genre === genre) && (!year || String(album.year) === year));

  return (
    <>
      {receipt && <PublishNotice key={receipt.commit ?? receipt.message} receipt={receipt}
        active={active.some(album => album.slug === receipt.slug)} noticeRef={notice} />}
      {error && (
        <div ref={alert} tabIndex={-1} className="manager-notice manager-error">
          <p role="alert">{error}</p>
          <button type="button" className={secondaryClass} disabled={disabled} onClick={reload}>Reload albums</button>
        </div>
      )}
      {view.kind !== 'list' && (
        <div className="manager-subview" ref={subview}>
          {(view.kind === 'create' || view.kind === 'edit') && (
            <AlbumEditorForm key={view.kind === 'edit' ? view.album.slug : 'create'} album={view.kind === 'edit' ? view.album : undefined}
              genres={genres} busy={disabled} onCancel={back} onSave={save} />
          )}
          {view.kind === 'order' && <AlbumOrder albums={active} disabled={disabled} onCancel={back}
            onSave={order => void save({ action: 'reorder', order, revision: catalog.orderRevision })} />}
          {view.kind === 'history' && <AlbumVersionHistory album={view.album} busy={disabled} onBack={back}
            onRestore={commit => void save({ action: 'restoreVersion', slug: view.album.slug, revision: view.album.revision, commit })} />}
        </div>
      )}
      {view.kind === 'list' && (
        <section className="manager-list" aria-label="Albums">
          <div className="manager-list-toolbar">
            <div className="manager-list-controls">
              <div className="manager-main-actions">
                <button type="button" id="manager-add" className={submitClass}
                  disabled={disabled} onClick={() => open({ kind: 'create' }, 'manager-add')}>
                  <Plus aria-hidden="true" size={17} /> Add album
                </button>
                <button type="button" id="manager-reorder" className={secondaryClass}
                  disabled={disabled || active.length < 2} onClick={() => open({ kind: 'order' }, 'manager-reorder')}>
                  <ListOrdered aria-hidden="true" size={17} /> Reorder albums
                </button>
              </div>
              <div className="manager-groups" role="group" aria-label="Album collection">
                {(['active', 'archived'] as const).map(collection => (
                  <button key={collection} type="button" aria-pressed={group === collection} disabled={disabled}
                    onClick={() => setGroup(collection)}>
                    {collection === 'active' ? 'Active' : 'Archived'}
                    <span>{collection === 'active' ? active.length : archived.length}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="manager-filters" role="group" aria-label="Filter albums">
              <label className="manager-search-field">
                <Search aria-hidden="true" size={17} />
                <input type="search" aria-label="Search albums" value={search} onChange={event => setSearch(event.target.value)}
                  className={inputClass} placeholder="Search by album or artist" />
              </label>
              <label className="manager-select">
                <select aria-label="Genre" value={genre} onChange={event => setGenre(event.target.value)} className={`${inputClass} site-filter`} data-active={genre !== ''}>
                  <option value="">All genres</option>
                  {genres.map(item => <option key={item}>{item}</option>)}
                </select>
                <ChevronDown aria-hidden="true" size={15} />
              </label>
              <label className="manager-select">
                <select aria-label="Year" value={year} onChange={event => setYear(event.target.value)} className={`${inputClass} site-filter`} data-active={year !== ''}>
                  <option value="">All years</option>
                  {years.map(item => <option key={item}>{item}</option>)}
                </select>
                <ChevronDown aria-hidden="true" size={15} />
              </label>
            </div>
          </div>
          {visible.length === 0 ? (
            <p role="status" className="manager-list-empty">
              {search || genre || year ? 'No albums match your filters.' : `No ${group} albums.`}
            </p>
          ) : (
            <ul className="manager-album-list" role="list">
              {visible.map(album => {
                const editId = `manager-edit-${album.slug}`;
                return (
                  <li key={album.slug} className="manager-album-row">
                    <span className="manager-rank">
                      {!album.archived && <><span className="sr-only">Rank </span>{String(album.rank).padStart(2, '0')}</>}
                    </span>
                    <Cover album={album} />
                    <div className="manager-row-copy">
                      <p className="manager-album-title">{album.album}</p>
                      <p className="manager-album-meta">{album.artist} · {album.year} · {album.genre}</p>
                    </div>
                    <div className="manager-row-actions">
                      <button type="button" id={editId} className={secondaryClass} disabled={disabled}
                        aria-label={`Edit ${album.album}`} onClick={() => open({ kind: 'edit', album }, editId)}>
                        Edit
                      </button>
                      <MoreAlbumActions
                        album={album}
                        disabled={disabled}
                        onHistory={controlId => open({ kind: 'history', album }, controlId)}
                        onArchiveChange={() => void save({ action: album.archived ? 'restore' : 'archive', slug: album.slug, revision: album.revision })}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
