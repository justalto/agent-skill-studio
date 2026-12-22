import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts')) return 'charts';
          if (id.includes('node_modules/jszip') || id.includes('node_modules/js-yaml') || id.includes('node_modules/marked') || id.includes('node_modules/dompurify')) {
            return 'parsing';
          }
          if (id.includes('node_modules/react')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
