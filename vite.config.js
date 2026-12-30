import { defineConfig } from 'vite';
import { gameServer } from './server/game-server.js';

export default defineConfig({
  base: './',
  plugins: [gameServer()],
  server: { port: 5173, open: false, watch: { ignored: ['**/.data/**', '**/tools/**'] } },
  preview: { port: 4173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
