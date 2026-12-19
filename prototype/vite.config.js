import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const previewHost = process.env.EASYFLOW_PREVIEW_HOST;

export default defineConfig({
  plugins: [react()],
  server: previewHost ? { allowedHosts: [previewHost] } : {},
});
