import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Image } from 'lucide-react';
import type { ManagedAlbum } from '../lib/album-management';
import { getAlbumCoverPath } from '../lib/album-assets';
import { inputClass, secondaryClass, submitClass } from './album-admin-styles';
import './album-editor.css';

const online = import.meta.env.PROD;

function encodeFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('The cover file could not be read.'));
    reader.readAsDataURL(file);
  });
}

async function prepareCover(file: File) {
  if (!file.size || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a cover smaller than 10 MB.');
  }
  const cover = await createImageBitmap(file).catch(() => {
    throw new Error('Choose a valid JPEG, PNG, or WebP image.');
  });

  function renderWebp(maxEdge: number, quality: number): Promise<Blob> {
    const scale = Math.min(1, maxEdge / Math.max(cover.width, cover.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(cover.width * scale));
    canvas.height = Math.max(1, Math.round(cover.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The browser could not prepare the artwork.');
    context.imageSmoothingQuality = 'high';
    context.drawImage(cover, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob?.type === 'image/webp') resolve(blob);
        else reject(new Error('The browser could not create WebP artwork.'));
      }, 'image/webp', quality);
    });
  }

  try {
    let uploadCover: Blob = file;
    if (online) {
      uploadCover = await renderWebp(1600, 0.87);
      if (uploadCover.size > 2 * 1024 * 1024) uploadCover = await renderWebp(1200, 0.78);
      if (uploadCover.size > 2 * 1024 * 1024) throw new Error('Choose a smaller album cover.');
    }
    const thumbnail = await renderWebp(480, 0.82);
    const [originalData, thumbnailData] = await Promise.all([encodeFile(uploadCover), encodeFile(thumbnail)]);
    return { cover: originalData, thumbnail: thumbnailData };
  } finally {
    cover.close();
  }
}

export default function AlbumEditorForm({ album, genres, busy, onCancel, onSave }: {
  album?: ManagedAlbum;
  genres: string[];
  busy: boolean;
  onCancel: () => void;
  onSave: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  const [fileError, setFileError] = useState('');
  const [preparing, setPreparing] = useState(false);
  const artworkInput = useRef<HTMLInputElement>(null);
  const disabled = busy || preparing;

  useEffect(() => {
    if (!file) { setPreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (fileError && !disabled) artworkInput.current?.focus();
  }, [fileError, disabled]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const fields = new FormData(event.currentTarget);
    const artwork = fields.get('artwork');
    fields.delete('artwork');
    setPreparing(true);
    setFileError('');
    try {
      const images = artwork instanceof File && artwork.size > 0 ? await prepareCover(artwork) : {};
      await onSave({ ...Object.fromEntries(fields), ...images, action: album ? 'edit' : 'create', revision: album?.revision });
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'The artwork could not be prepared.');
    } finally {
      setPreparing(false);
    }
  }

  function clearArtwork() {
    if (!artworkInput.current) return;
    artworkInput.current.value = '';
    setFile(undefined);
    setFileError('');
    artworkInput.current.focus();
  }

  const selectedCover = preview?.file === file ? preview?.url : undefined;
  const cover = selectedCover || (album && String(import.meta.env.BASE_URL) + getAlbumCoverPath(album.image));

  return (
    <section className="admin-editor-panel" aria-labelledby="album-editor-title">
      <header className="admin-editor-header">
        <div>
          <h2 id="album-editor-title" tabIndex={-1}>{album ? 'Edit album' : 'Add an album'}</h2>
          {album && <p>{album.album} · {album.artist}</p>}
        </div>
        <button type="button" onClick={onCancel} disabled={disabled} className={secondaryClass}>
          <ArrowLeft aria-hidden="true" size={16} /> Back to albums
        </button>
      </header>

      <form onSubmit={submit} aria-busy={disabled}>
        <div className="admin-editor-layout">
          <div className="admin-editor-column">
            <fieldset className="admin-editor-group" disabled={disabled}>
              <legend>Album details</legend>
              <div className="admin-editor-fields">
                <label className="admin-editor-field">
                  <span>Album title</span>
                  <input name="album" defaultValue={album?.album} required maxLength={120} className={inputClass} />
                </label>
                <label className="admin-editor-field">
                  <span>Artist</span>
                  <input name="artist" defaultValue={album?.artist} required maxLength={120} className={inputClass} />
                </label>
              </div>
              <div className="admin-editor-fields admin-editor-fields--metadata">
                <label className="admin-editor-field">
                  <span>Release year</span>
                  <input name="year" defaultValue={album?.year} type="number" min={1900} max={2100} required className={inputClass} />
                </label>
                <label className="admin-editor-field">
                  <span>Genre</span>
                  <input name="genre" defaultValue={album?.genre} list="album-genres" required maxLength={60} className={inputClass} />
                  <datalist id="album-genres">{genres.map(genre => <option key={genre} value={genre} />)}</datalist>
                </label>
                <label className="admin-editor-field">
                  <span>Rating</span>
                  <select name="rating" defaultValue={album?.rating ?? 5} className={inputClass}>
                    {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} / 5</option>)}
                  </select>
                </label>
              </div>
            </fieldset>

            <fieldset className="admin-editor-group" disabled={disabled}>
              <legend>Listening links</legend>
              <div className="admin-editor-fields">
                <label className="admin-editor-field">
                  <span>Spotify album link or ID</span>
                  <input name="spotify" defaultValue={album?.spotify_id} required maxLength={500} className={inputClass} />
                </label>
                <label className="admin-editor-field">
                  <span>Apple Music album link</span>
                  <input name="apple" defaultValue={album?.apple_url} type="url" required maxLength={500} className={inputClass} />
                </label>
                <div className="admin-editor-field admin-editor-field--wide">
                  <label htmlFor="album-youtube-music">YouTube Music album link <small>(optional)</small></label>
                  <input
                    id="album-youtube-music"
                    name="youtube"
                    type="url"
                    defaultValue={album?.youtube_music_url}
                    maxLength={500}
                    aria-describedby="album-youtube-music-help"
                    className={inputClass}
                  />
                  <p id="album-youtube-music-help" className="admin-editor-help">Leave blank to search YouTube Music by album and artist.</p>
                </div>
              </div>
            </fieldset>

            <label className="admin-editor-field admin-editor-group">
              <span className="admin-editor-notes-label">Album notes</span>
              <textarea name="summary" defaultValue={album?.summary} rows={6} required maxLength={4000} disabled={disabled} className={inputClass} />
            </label>
          </div>

          <div className="admin-editor-column admin-editor-column--aside">
            <fieldset className="admin-editor-group" disabled={disabled}>
              <legend>Artwork</legend>
              <div className="admin-editor-cover">
                {cover ? (
                  <img src={cover} alt={selectedCover ? 'Selected cover preview' : 'Current album cover'} />
                ) : (
                  <div>
                    <Image aria-hidden="true" size={23} strokeWidth={1.5} />
                    No cover selected
                  </div>
                )}
              </div>
              <div className="admin-editor-upload">
                <label className="admin-editor-field">
                  <span>{album ? 'Replace cover' : 'Album cover'} {album && <small>(optional)</small>}</span>
                  <input
                    ref={artworkInput}
                    name="artwork"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required={!album}
                    aria-invalid={fileError ? true : undefined}
                    aria-describedby={fileError ? 'album-artwork-help album-artwork-error' : 'album-artwork-help'}
                    onChange={event => {
                      setFile(event.currentTarget.files?.[0]);
                      setFileError('');
                    }}
                    className={`${inputClass} admin-editor-file`}
                  />
                </label>
                <p className="admin-editor-help" id="album-artwork-help">JPEG, PNG, or WebP up to 10 MB.</p>
                {file && <button type="button" className={`${secondaryClass} admin-editor-clear`} onClick={clearArtwork}>Clear selection</button>}
                {fileError && <p className="admin-editor-error" id="album-artwork-error" role="alert">{fileError}</p>}
              </div>
            </fieldset>

            <fieldset className="admin-editor-group" disabled={disabled}>
              <legend>Collection settings</legend>
              {!album && (
                <label className="admin-editor-field">
                  <span>Rank <small>(optional)</small></span>
                  <input name="rank" type="number" min={1} placeholder="Next available" className={inputClass} />
                </label>
              )}
              <label className="admin-editor-field">
                <span>URL slug {!album && <small>(optional)</small>}</span>
                <input name="slug" readOnly={Boolean(album)} defaultValue={album?.slug} placeholder="Generated from the album title" maxLength={120} className={inputClass} />
              </label>
            </fieldset>
          </div>
        </div>

        <div className="admin-editor-actions">
          <button type="button" className={secondaryClass} onClick={onCancel} disabled={disabled}>Cancel</button>
          <button type="submit" className={submitClass} disabled={disabled}>
            {busy ? 'Saving…' : preparing ? 'Preparing artwork…' : album ? 'Save changes' : (online ? 'Publish album' : 'Save album')}
          </button>
        </div>
      </form>
    </section>
  );
}
