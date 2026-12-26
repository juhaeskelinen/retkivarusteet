import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// npm run dev serves the interface with live reload and passes the API on to a running program. That is
// the program on its default port unless RETKIVARUSTEET_API names another one, such as a trial copy.
const api = process.env.RETKIVARUSTEET_API ?? 'http://127.0.0.1:5087';

export default defineConfig({
  plugins: [react()],
  build: {
    // The program serves this folder; see src/server.js.
    outDir: '../dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
  },
  server: {
    proxy: { '/api': api },
  },
});
