import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { request } from '../lib/album-admin-api';
import { getAlbumThumbnailPath } from '../lib/album-assets';
import type { AlbumVersion, ManagedAlbum } from '../lib/album-management';
import { secondaryClass } from './album-admin-styles';
import './album-editor.css';

const github = 'https://github.com/clnsdzy/my-fav-albums';
const raw = 'https://raw.githubusercontent.com/clnsdzy/my-fav-albums';
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function AlbumVersionHistory({ album, busy, onBack, onRestore }: {
  album: ManagedAlbum;
  busy: boolean;
  onBack: () => void;
  onRestore: (commit: string) => void;
}) {
  const [versions, setVersions] = useState<AlbumVersion[]>([]);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loadedPage, setLoadedPage] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void request<{ versions: AlbumVersion[]; hasMore: boolean }>(
      `albums?history=${encodeURIComponent(album.slug)}&page=${page}`, { signal: controller.signal },
    ).then(result => {
      if (controller.signal.aborted) return;
      setVersions(previous => [...previous, ...result.versions.filter(version => !previous.some(item => item.commit === version.commit))]);
      setMore(result.hasMore);
      setLoadedPage(page);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'The album history could not be loaded.');
    });
    return () => controller.abort();
  }, [album.slug, page, attempt]);

  return (
    <section className="admin-editor-panel" aria-labelledby="album-history-title">
      <header className="admin-editor-header">
        <div>
          <h2 id="album-history-title" tabIndex={-1}>Revision history</h2>
          <p>{album.album} · {album.artist}</p>
        </div>
        <button type="button" className={secondaryClass} disabled={busy} onClick={onBack}>
          <ArrowLeft aria-hidden="true" size={16} /> Back to albums
        </button>
      </header>

      {versions.length > 0 && (
        <ul className="admin-history-list">
          {versions.map(version => (
            <li key={version.commit} className="admin-history-row">
              <img src={`${raw}/${version.commit}/public/${getAlbumThumbnailPath(version.album.image)}`}
                alt="" width={56} height={56} loading="lazy" className="admin-history-cover" />
              <div className="admin-history-details">
                <div className="admin-history-title">
                  <h3>{version.album.album}</h3>
                  {version.current && <span>Current</span>}
                </div>
                <p>{version.album.artist} · {version.album.year} · {version.album.genre} · {version.album.rating}/5</p>
                <p><time dateTime={version.date}>{dateFormat.format(new Date(version.date))}</time> · {version.message}</p>
                <details className="admin-history-notes">
                  <summary>Album notes</summary>
                  <p>{version.album.summary}</p>
                </details>
              </div>
              <div className="admin-history-actions">
                <a href={`${github}/commit/${version.commit}`} className={secondaryClass} target="_blank" rel="noreferrer">
                  View commit <ArrowUpRight aria-hidden="true" size={14} />
                </a>
                {!version.current && (
                  <button type="button" className={secondaryClass} disabled={busy} onClick={() => onRestore(version.commit)}>Restore version</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <div className="admin-history-status">
          <p role="alert">{error}</p>
          <button type="button" className={secondaryClass} disabled={busy} onClick={() => { setError(''); setAttempt(count => count + 1); }}>Retry loading history</button>
        </div>
      )}
      {!error && loadedPage < page && <p role="status" className="admin-history-status">Loading history…</p>}
      {!error && loadedPage === page && versions.length === 0 && !more && <p className="admin-history-status">No versions found.</p>}
      {!error && loadedPage === page && more && (
        <div className="admin-history-status">
          <button type="button" className={secondaryClass} disabled={busy} onClick={() => setPage(value => value + 1)}>Load older revisions</button>
        </div>
      )}
    </section>
  );
}
