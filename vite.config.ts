
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  optimizeDeps: {
    exclude: ['lucide-react'],
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          // Three.js and React Three Fiber ecosystem
          if (
            /node_modules\/(three|@react-three\/fiber|@react-three\/drei|@react-three\/postprocessing|postprocessing)\//.test(id)
          ) {
            return 'three-vendor';
          }

          // React core dependencies
          if (
            /node_modules\/(react|react-dom|scheduler)\//.test(id)
          ) {
            return 'react-vendor';
          }
        },
      },
    },
  },
});
