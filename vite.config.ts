import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/*
  Base path is env-driven so one build config serves both hosts:
    - Vercel (and dev) build at the domain root -> "/"
    - GitHub Pages serves a project site under /<repo>/ -> set BASE_PATH=/speakup/
  Vercel sets no BASE_PATH, so it just works at root.
*/
const base = process.env.BASE_PATH ?? '/';

/**
 * The public site address, used to make link-preview URLs absolute.
 * WhatsApp and most chat apps ignore a relative og:image, so the preview
 * card stayed blank. Order: an explicit SITE_URL, then whatever the host
 * tells the build (Vercel production domain, GitHub Pages repo URL).
 */
function siteUrl(): string | null {
  const explicit = process.env.SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  const repo = process.env.GITHUB_REPOSITORY; // "owner/name" inside GitHub Actions
  if (repo) {
    const [owner] = repo.split('/');
    return `https://${owner.toLowerCase()}.github.io`;
  }
  return null;
}

function absoluteSocialMeta(): Plugin {
  return {
    name: 'speakup-absolute-social-meta',
    // 'pre' so this runs before Vite prefixes root-relative URLs with the base.
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const site = siteUrl();
        if (!site) return html; // local builds keep relative paths
        const root = `${site}${base}`;
        return html
          .replace(/content="\/og-image\.jpg"/g, `content="${root}og-image.jpg"`)
          .replace('<meta property="og:type"', `<meta property="og:url" content="${root}" />\n    <meta property="og:type"`);
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [react(), absoluteSocialMeta()],
  base,
}));
