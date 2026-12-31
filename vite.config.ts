import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/client',
  build: { outDir: '../../dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
