// apps/tryon/frontend/vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PROXY = process.env.VITE_DEV_API || 'http://localhost:3080';
const API_BASE_PATH = process.env.VITE_API_BASE_PATH || ''; // e.g. '/tryon' or ''

export default defineConfig({
  // Use explicit base for production builds; set VITE_PUBLIC_BASE=/style-studio/
  // Dev server ignores this, so local dev remains unchanged
  base: process.env.VITE_PUBLIC_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // ✅ keys are plain prefixes, no caret
      '/api': {
        target: API_PROXY,
        changeOrigin: true,
        secure: false,
        rewrite: (p) => p.replace(/^\/api/, `${API_BASE_PATH}/api`),
      },
      '/tryon/api': {
        target: API_PROXY,
        changeOrigin: true,
        secure: false,
        rewrite: (p) => p.replace(/^\/tryon/, `${API_BASE_PATH}/tryon`),
      },
    },
  },
});
