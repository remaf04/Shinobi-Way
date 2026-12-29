import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained HTML file, so it can be hosted anywhere or opened from disk.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
