import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is the build tool / dev server for React.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
