import { useState } from 'react';
import './design-switch.css';

export type Design = 'modern' | 'studio';
const storageKey = 'album-design';
const parameter = 'design';

export function getDesign(): Design {
  const override = new URLSearchParams(window.location.search).get(parameter);
  if (override === 'modern' || override === 'studio') return override;
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === 'modern' || saved === 'studio') return saved;
  } catch { /* Storage may be unavailable. */ }
  return 'modern';
}

function switchDesign(design: Design) {
  const url = new URL(window.location.href);
  try {
    window.localStorage.setItem(storageKey, design);
    url.searchParams.delete(parameter);
  } catch {
    url.searchParams.set(parameter, design);
  }
  // Keep the router's URL, including its hash and query parameters.
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url.href);
  window.location.reload();
}

export function DesignSwitch() {
  const [design] = useState(getDesign);
  return (
    <div className="design-switch" role="group" aria-label="Site design">
      {(['modern', 'studio'] as const).map(option => (
        <button key={option} type="button" aria-pressed={design === option}
          onClick={() => { if (option !== design) switchDesign(option); }}>
          {option === 'modern' ? 'Modern' : 'Studio'}
        </button>
      ))}
    </div>
  );
}
