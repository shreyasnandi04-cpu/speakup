import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

// Apply the persisted theme before first paint so there is no flash of the
// wrong surface color.
try {
  // Migrate speakup.v2 to speakup.v2
  if (!localStorage.getItem('speakup.v2') && localStorage.getItem('speakup.v2')) {
    localStorage.setItem('speakup.v2', localStorage.getItem('speakup.v2')!);
  }

  const saved = JSON.parse(
    localStorage.getItem('speakup.v2') ?? 
    localStorage.getItem('speakup.v2') ?? 
    localStorage.getItem('speakup.v1') ?? 
    '{}'
  );
  if (saved?.state?.theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }
} catch {
  /* first run — dark default applies */
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* basename tracks Vite's base so routes resolve both at "/" in dev and
        under "/speakup/" on GitHub Pages. */}
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
