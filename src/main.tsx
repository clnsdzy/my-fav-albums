import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const baseUrl = import.meta.env.BASE_URL;
const { pathname, search, hash } = window.location;
const relativePath = pathname.slice(baseUrl.length);

function legacyRoute() {
  const { hash, search } = window.location;
  const match = /^#(\/(?:admin\/?|album\/[^/?#]+\/?|playlists(?:\/[^/?#]+)?\/?)?)(\?[^#]*)?(#.*)?$/.exec(hash);
  if (match) return match[1] + (match[2] ?? search) + (match[3] ?? '');
}

// Upgrade old bookmarks before the browser router reads the current URL.
if (baseUrl === '/') {
  const route = legacyRoute();
  if (route) window.history.replaceState(window.history.state, '', route);
  window.addEventListener('hashchange', () => {
    const route = legacyRoute();
    if (route) window.location.replace(route);
  });
}

// GitHub Pages serves 404.html for old album URLs. Move the route into the hash.
if (baseUrl !== '/' && pathname.startsWith(baseUrl) && /^album\/[^/]+\/?$/.test(relativePath)) {
  window.location.replace(`${baseUrl}#/${relativePath.replace(/\/$/, '')}${search}${hash}`);
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
