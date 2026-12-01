import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// TEAM 1 (UI) + TEAM 4 (deploy): Vite serves the frontend on localhost:5173.
// For serverless /api routes: `npm run dev:api` in a second terminal (local Node server,
// proxied below), or `npx vercel dev`, or a deployed preview.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // /api → server locale di `npm run dev:api` (TEAM 3). Con `vercel dev` non serve.
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
});
