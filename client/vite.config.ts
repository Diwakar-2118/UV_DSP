import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // PGlite (in-browser PostgreSQL for the SQL Playground) ships its own WebAssembly; let Vite serve it as-is.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  server: {
    port: Number(process.env.CLIENT_PORT ?? 5173),
    strictPort: true,
    proxy: { '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:4000', changeOrigin: true } },
  },
  preview: {
    port: Number(process.env.CLIENT_PORT ?? 4173),
    proxy: { '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:4000', changeOrigin: true } },
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: { manualChunks: { charts: ['recharts'], vendor: ['react', 'react-dom', 'react-router-dom'] } },
      // PGlite bundles Node-only code paths (fs, eval) that never run in the browser; keep the build log readable.
      onwarn(warning, warn) {
        if (String(warning.id ?? warning.message).includes('@electric-sql/pglite')) return;
        warn(warning);
      },
    },
  },
});
