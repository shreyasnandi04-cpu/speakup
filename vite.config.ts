import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  /*
    GitHub Pages serves a project site from /<repo>/, so the production build
    needs that prefix on every asset URL. Dev stays at "/" — otherwise the local
    server moves to localhost:5173/speakup/ for no benefit.
  */
  base: command === 'build' ? '/speakup/' : '/',
}));
