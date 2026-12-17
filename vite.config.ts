import { defineConfig } from 'vite';

export default defineConfig({
  base: '/animation-engine/',
  server: { port: 5173, open: true },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
