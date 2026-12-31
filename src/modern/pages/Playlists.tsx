import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Disc3, ListMusic } from 'lucide-react';
import type { Playlist } from '../../../spotify-status/playlists';
import type { CollectionView } from '../../types';
import catalog from '../../playlist-catalog.json';
import logo from '../../assets/streaming/spotify.svg';
import '../../pages/playlists.css';

const featured = import.meta.env.BASE_URL + 'api/featured';
const endpoint = import.meta.env.DEV
  ? import.meta.env.BASE_URL + 'api/playlists'
  : import.meta.env.VITE_SPOTIFY_STATUS_URL?.replace(/now-playing$/, 'playlists');

export async function lookup(key: string, signal?: AbortSignal): Promise<Playlist | null> {
  const id = key.replace(/^private:/, '');
  const service = key.startsWith('private:') ? featured : endpoint;
  if (!service) throw new Error('Spotify is not configured.');
  const response = await fetch(service + '?id=' + id, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Spotify is unavailable.');
  const data = await response.json();
  if (data?.id !== id) throw new Error('Invalid playlist response.');
  const description = document.createElement('textarea');
  // Decode entities while keeping literal markup as text.
  description.innerHTML = data.description.replaceAll('<', '&lt;');
  return { ...data, description: description.value };
}

export function CollectionSwitch({ playlists, albums, onLeave }: {
  playlists?: boolean; albums?: CollectionView; onLeave?: () => void;
}) {
  return <nav className="collection-switch" aria-label="Collection">
    <Link aria-current={!playlists ? 'page' : undefined} to={'/' + (albums?.search ?? '')}
      state={{ collectionReturn: albums }} onClick={playlists ? onLeave : event => event.preventDefault()}>
      <Disc3 size={17} /> Albums
    </Link>
    <Link aria-current={playlists ? 'page' : undefined} to="/playlists" onClick={!playlists ? onLeave : event => event.preventDefault()}>
      <ListMusic size={17} /> Playlists
    </Link>
  </nav>;
}

function Artwork({ playlist }: { playlist: Playlist }) {
  return playlist.cover ? <img className="playlist-cover" src={playlist.cover} alt="" />
    : <div className="playlist-cover"><ListMusic size={48} /></div>;
}

function Stats({ playlist }: { playlist: Playlist }) {
  return <span className="playlist-stats">
    <img src={logo} width="20" height="20" alt="Spotify" />
    {playlist.total != null && playlist.total + (playlist.total === 1 ? ' track' : ' tracks')}
    {playlist.minutes != null && ' · ' + playlist.minutes + ' min'}
  </span>;
}

export function Playlists({ albums, scroll }: { albums?: CollectionView; scroll: RefObject<number> }) {
  const { id } = useParams();
  const [list, setList] = useState<Playlist[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    async function refresh() {
      let ids: string[] = catalog;
      try {
        const response = await fetch(featured, { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (Array.isArray(data?.ids)) ids = data.ids;
      } catch {
        if (controller.signal.aborted) return;
      }
      const results = await Promise.allSettled(ids.map(key => lookup(key, controller.signal)));
      if (controller.signal.aborted) return;
      setList(results.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []));
      setFailed(results.some(result => result.status === 'rejected'));
      setLoading(false);
    }
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      controller.abort();
    };
  }, [attempt]);

  useLayoutEffect(() => {
    window.scrollTo({ top: id ? 0 : scroll.current, behavior: 'instant' });
    if (!id && !loading) return () => { scroll.current = window.scrollY; };
  }, [id, loading, scroll]);

  const selected = list.find(p => p.id === id);
  return <main className="site-container collection-page" id="main-content" tabIndex={-1}>
    {id ? <Link to="/playlists" className="site-back playlist-back"><ArrowLeft size={17} /> My Playlists</Link> : <>
      <CollectionSwitch playlists albums={albums} onLeave={() => { scroll.current = window.scrollY; }} />
      <div className="collection-intro"><div className="collection-intro-copy">
        <h1>My Playlists</h1><p>Mixes I’ve put together on Spotify.</p>
      </div></div>
    </>}
    {loading ? <p role="status">Loading playlists…</p> : <>
      {failed && <p role="alert">Some playlists couldn’t load. <button onClick={() => retry(attempt + 1)}>Try again</button></p>}
      {id ? selected ? <article className="playlist-detail">
        <Artwork playlist={selected} />
        <div>
          <h1>{selected.name}</h1>
          <Stats playlist={selected} />
          <p>{selected.description}</p>
          {selected.private && <p>Private on Spotify. Sign in to Spotify with an account that has access to play it.</p>}
          <a className="playlist-open" href={'https://open.spotify.com/playlist/' + id} target="_blank" rel="noreferrer">Open in Spotify ↗</a>
        </div>
        {!selected.private && <iframe title={selected.name + ' tracklist and player'} src={'https://open.spotify.com/embed/playlist/' + id}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" height="480" width="100%" />}
      </article> : !failed && <p>This playlist is unavailable.</p>
      : list.length ? <ul className="collection-grid" aria-label="Playlists">
        {list.map(p => <li key={p.id}>
          <Link className="collection-card playlist-card" to={'/playlists/' + p.id}>
            <Artwork playlist={p} /><h2>{p.name}</h2><Stats playlist={p} /><p>{p.description}</p>
          </Link>
        </li>)}
      </ul> : !failed && <p className="playlist-empty">No playlists featured yet.</p>}
    </>}
  </main>;
}
