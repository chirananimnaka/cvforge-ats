import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Automatically uses '/cvforge-ats/' when deployed to GitHub Pages, and '/' locally
export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE_PATH || (command === 'build' && process.env.GITHUB_ACTIONS ? '/cvforge-ats/' : '/'),
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'esnext',
  },
}));
