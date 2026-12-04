import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { outDir: '../public/3d', emptyOutDir: true, chunkSizeWarningLimit: 4000, target: 'es2020' },
  server: { port: 5173 },
});
