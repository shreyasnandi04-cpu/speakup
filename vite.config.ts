import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/*
  Base path is env-driven so one build config serves both hosts:
    - Vercel (and dev) build at the domain root -> "/"
    - GitHub Pages serves a project site under /<repo>/ -> set BASE_PATH=/speakup/
  Vercel sets no BASE_PATH, so it just works at root.
*/
// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [react()],
  base: process.env.BASE_PATH ?? '/',
}));
