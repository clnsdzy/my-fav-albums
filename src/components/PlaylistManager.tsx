import { useEffect, useState } from 'react';
import { request } from '../lib/album-admin-api';
import { lookup } from '../pages/Playlists';

type Catalog = { ids: string[] };

export default function PlaylistManager() {
  const [ids, setIds] = useState<string[]>();
  const [names, setNames] = useState<Record<string, string>>({});
  const [url, setUrl] = useState('');
  const [sharePrivate, setSharePrivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    request<Catalog>('playlists', { signal: controller.signal }).then(data => setIds(data.ids))
      .catch(error => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    ids?.forEach(id => {
      lookup(id, controller.signal).then(p => {
        if (p) setNames(old => ({ ...old, [id]: p.name }));
      }).catch(() => {}); // Keep unavailable entries removable by ID.
    });
    return () => controller.abort();
  }, [ids]);

  async function save(next: string[]) {
    setBusy(true);
    setMessage('Saving…');
    try {
      const result = await request<Catalog>('playlists', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ previous: ids, ids: next }),
      });
      setIds(result.ids);
      setUrl('');
      setSharePrivate(false);
      setMessage(import.meta.env.DEV ? 'Saved locally.' : 'Saved. Open Playlists to see the updated gallery.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  function move(index: number, offset: number) {
    if (!ids) return;
    const next = [...ids];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    void save(next);
  }

  return <details className="playlist-manager">
    <summary>Spotify playlists {ids && '(' + ids.length + ')'}</summary>
    <p>Add playlists by clnsdzy. Each change saves immediately.</p>
    <label>
      <input type="checkbox" checked={sharePrivate} disabled={busy}
        onChange={event => setSharePrivate(event.target.checked)} /> Feature this playlist even when private on Spotify
    </label>
    {sharePrivate && <p>Everyone can see its name, artwork, description and track count. Its ID will remain in Git history. Spotify playback permissions stay unchanged.</p>}
    <form onSubmit={event => {
      event.preventDefault();
      const id = url.trim().match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/([a-zA-Z0-9]{22})\/?(?:[?#].*)?$/)?.[1];
      if (!id || !ids) return setMessage('Paste a Spotify playlist link from open.spotify.com.');
      const key = sharePrivate ? 'private:' + id : id;
      if (ids.includes(key)) return setMessage('That playlist is already featured.');
      const index = ids.findIndex(item => item.replace(/^private:/, '') === id);
      if (sharePrivate && !window.confirm('Publish this playlist’s details to everyone, even when private on Spotify?')) return;
      void save(index < 0 ? [...ids, key] : ids.map((item, i) => i === index ? key : item));
    }}>
      <input aria-label="Spotify playlist URL" placeholder="https://open.spotify.com/playlist/…" type="url" required
        value={url} disabled={busy} onChange={event => setUrl(event.target.value)} />
      <button disabled={busy || !ids}>Add playlist</button>
    </form>
    <p role="status">{message}</p>
    <ol>{ids?.map((id, i) => <li key={id}>
      <a href={'https://open.spotify.com/playlist/' + id.replace(/^private:/, '')} target="_blank" rel="noreferrer">{i + 1}. {names[id] || id} {id.startsWith('private:') && '· Shared even if private'}</a>
      <button disabled={busy || !i} onClick={() => move(i, -1)}>Up</button>
      <button disabled={busy || i === ids.length - 1} onClick={() => move(i, 1)}>Down</button>
      <button disabled={busy} onClick={() => {
        if (window.confirm('Remove ' + (names[id] || id) + ' from the gallery?')) void save(ids.filter(key => key !== id));
      }}>Remove</button>
    </li>)}</ol>
  </details>;
}
