import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import 'goey-toast/styles.css';
import './index.css';

// Apply the persisted theme before first paint. Light is the product default;
// an explicit saved dark preference still wins.
try {
  const saved = JSON.parse(localStorage.getItem('speakup.v2') ?? localStorage.getItem('speakup.v1') ?? '{}');
  const savedDark = saved?.state?.theme === 'dark' && saved?.state?.themePreferenceSaved === true;
  document.documentElement.setAttribute('data-theme', savedDark ? 'dark' : 'light');
} catch {
  document.documentElement.setAttribute('data-theme', 'light');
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
