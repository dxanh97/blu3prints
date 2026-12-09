import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/blu3prints/',
  plugins: [react()],
  server: { port: 5173 },
});
