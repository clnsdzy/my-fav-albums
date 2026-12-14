import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, LockOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import AlbumManager from '../components/AlbumManager';
import PlaylistManager from '../components/PlaylistManager';
import { inputClass, secondaryClass, submitClass } from '../components/album-admin-styles';
import { request, RequestError } from '../lib/album-admin-api';
import './album-admin.css';

type EditorStatus = 'loading' | 'unconfigured' | 'locked' | 'unlocked' | 'unavailable';
type Session = { pinConfigured: boolean; authenticated: boolean };

const online = import.meta.env.PROD;

export default function AlbumAdmin() {
  const [status, setStatus] = useState<EditorStatus>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void request<Session>('session', { signal: controller.signal }).then(session => {
      setStatus(session.authenticated ? 'unlocked' : session.pinConfigured ? 'locked' : 'unconfigured');
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return;
      setStatus('unavailable');
      setError(reason instanceof RequestError ? reason.message : 'The editor could not connect to the server.');
    });
    return () => controller.abort();
  }, []);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const pin = new FormData(form).get('pin');
    setBusy(true);
    setError('');
    try {
      await request('session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      setStatus('unlocked');
      heading.current?.focus({ preventScroll: true });
    } catch (reason) {
      form.reset();
      setError(reason instanceof RequestError ? reason.message : 'The editor could not be unlocked. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    setBusy(true);
    setError('');
    try {
      await request('session', { method: 'DELETE' });
      setStatus('locked');
      heading.current?.focus({ preventScroll: true });
    } catch (reason) {
      setError(reason instanceof RequestError ? reason.message : 'The editor could not be locked. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="site-container site-subpage album-admin" id="main-content" tabIndex={-1}>
      <div className="album-admin__navigation">
        <Link to="/" className="site-back">
          <ArrowLeft aria-hidden="true" size={17} /> Back to collection
        </Link>
        {status === 'unlocked' && (
          <button type="button" onClick={lock} disabled={busy} className={secondaryClass}>
            <Lock aria-hidden="true" size={15} /> Lock editor
          </button>
        )}
      </div>
      <h1 className="album-admin__title" ref={heading} tabIndex={-1}>Manage collection</h1>
      {status === 'unlocked' && <PlaylistManager />}
      {error && <p role="alert" className="album-admin__notice">{error}</p>}
      {status === 'loading' && <p role="status" className="album-admin__status">Checking editor access…</p>}
      {status === 'unconfigured' && (
        <p className="album-admin__notice">
          {online
            ? 'The online editor is waiting for server setup.'
            : <>Set <code>ALBUM_ADMIN_PIN</code> to a 6–12 digit PIN in <code>.env.local</code> and restart Vite.</>}
        </p>
      )}
      {status === 'locked' && (
        <form onSubmit={unlock} className="album-admin__unlock" aria-busy={busy}>
          <label className="album-admin__pin">
            <span>Editor PIN</span>
            <input name="pin" type="password" inputMode="numeric" pattern={online ? '[0-9]{12}' : '[0-9]{6,12}'} maxLength={12} autoComplete="off" required className={inputClass} />
          </label>
          <button type="submit" disabled={busy} className={submitClass}>
            <LockOpen aria-hidden="true" size={16} /> {busy ? 'Unlocking…' : 'Unlock editor'}
          </button>
        </form>
      )}
      {status === 'unlocked' && <AlbumManager locking={busy} />}
    </main>
  );
}
