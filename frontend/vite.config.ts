import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom)/,
            },
            {
              name: 'mui-icons',
              test: /node_modules[\\/]@mui[\\/]icons-material/,
            },
            {
              name: 'mui-core',
              test: /node_modules[\\/](@mui|@emotion)/,
            },
            {
              name: 'axios',
              test: /node_modules[\\/]axios/,
            },
          ],
        },
      },
    },
  },
});
