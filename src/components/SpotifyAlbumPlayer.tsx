import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type PlaybackState = 'idle' | 'playing' | 'paused' | 'buffering';
type Update = { data: { isPaused: boolean; isBuffering: boolean; position: number; duration: number; playingURI?: string } };
type Controller = {
  addListener: (event: string, listener: (event: Update) => void) => void;
  destroy: () => void;
};
type IframeAPI = {
  createController: (element: HTMLElement, options: { url: string; width: string; height: number }, callback: (controller: Controller) => void) => void;
};
type SpotifyWindow = Window & { onSpotifyIframeApiReady?: (api: IframeAPI) => void };

let apiPromise: Promise<IframeAPI> | undefined;
function loadSpotifyApi(): Promise<IframeAPI> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<IframeAPI>((resolve, reject) => {
    const spotifyWindow = window as SpotifyWindow;
    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    const timeout = window.setTimeout(fail, 10000);
    function fail() {
      window.clearTimeout(timeout);
      script.onerror = null;
      script.remove();
      delete spotifyWindow.onSpotifyIframeApiReady;
      apiPromise = undefined;
      reject(new Error('Spotify iframe API unavailable'));
    }
    script.onerror = fail;
    spotifyWindow.onSpotifyIframeApiReady = api => {
      window.clearTimeout(timeout);
      script.onerror = null;
      resolve(api);
    };
    document.body.appendChild(script);
  });
  return apiPromise;
}

function sizeFrame(container: HTMLElement, title: string, expanded: boolean) {
  const frame = container.querySelector('iframe');
  if (!frame) return;
  frame.title = title;
  // The compact phone layout needs a fixed internal viewport before scaling.
  frame.style.removeProperty('width');
  frame.style.removeProperty('height');
  frame.height = String(expanded ? 640 : 80);
}

export function SpotifyAlbumPlayer({ spotifyId, title, expanded, onPlaybackChange }: {
  spotifyId: string;
  title: string;
  expanded: boolean;
  onPlaybackChange: (state: PlaybackState) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const callback = useRef(onPlaybackChange);
  const dimensions = useRef({ title, expanded });
  const [fallback, setFallback] = useState(false);
  useLayoutEffect(() => { callback.current = onPlaybackChange; }, [onPlaybackChange]);
  useLayoutEffect(() => {
    dimensions.current = { title, expanded };
    if (host.current) sizeFrame(host.current, title, expanded);
  }, [title, expanded]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let active = true;
    let controller: Controller | undefined;
    let last: PlaybackState = 'idle';
    let started = false;
    let creationTimer: number | undefined;
    const mount = document.createElement('div');
    container.appendChild(mount);
    function report(state: PlaybackState) {
      if (active && last !== state) {
        last = state;
        callback.current(state);
      }
    }
    function useFallback() {
      if (!active) return;
      active = false;
      window.clearTimeout(creationTimer);
      controller?.destroy();
      controller = undefined;
      container?.replaceChildren();
      setFallback(true);
    }
    loadSpotifyApi().then(api => {
      if (!active) return;
      creationTimer = window.setTimeout(useFallback, 10000);
      try {
        api.createController(mount, {
          url: `https://open.spotify.com/album/${encodeURIComponent(spotifyId)}?theme=0`,
          width: '100%',
          height: dimensions.current.expanded ? 640 : 80,
        }, instance => {
          window.clearTimeout(creationTimer);
          if (!active) {
            instance.destroy();
            return;
          }
          controller = instance;
          sizeFrame(container, dimensions.current.title, dimensions.current.expanded);
          controller.addListener('playback_started', () => {
            if (!active) return;
            started = true;
            report('playing');
          });
          controller.addListener('playback_update', event => {
            if (!active || !event.data) return;
            const { isPaused, isBuffering } = event.data;
            if (isBuffering) {
              if (started || !isPaused) report('buffering');
            } else if (!isPaused) {
              started = true;
              report('playing');
            } else if (started) report('paused');
            else if (last === 'buffering') report('idle');
          });
        });
      } catch {
        useFallback();
      }
    }).catch(useFallback);
    return () => {
      active = false;
      window.clearTimeout(creationTimer);
      controller?.destroy();
      container.replaceChildren();
    };
  }, [spotifyId]);

  return fallback ? (
    <iframe title={title} src={`https://open.spotify.com/embed/album/${encodeURIComponent(spotifyId)}?utm_source=generator&theme=0`}
      width="100%" height={expanded ? 640 : 80} allowFullScreen
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
  ) : <div ref={host} style={{ width: '100%', height: expanded ? 640 : 80 }} />;
}
