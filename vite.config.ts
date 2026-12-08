import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build runs from any path, including GitHub Pages
// and a file copied to the demo laptop.
export default defineConfig({
  base: './',
  plugins: [react()],
});
