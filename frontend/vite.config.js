/**
 * SwiftShare - Vite Configuration
 * File: vite.config.js
 * Description: Sets up the build tool (Vite) to serve the frontend locally 
 * and bundle the assets for production deployment.
 */

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // 1. Root Directory
  // Since our HTML, CSS, and JS are inside the 'frontend' folder, 
  // we must tell Vite to use it as the root directory instead of the project root.
  root: 'frontend',

  // 2. Development Server Configuration
  server: {
    // Setting host to true allows the local server to be accessed by other devices 
    // on the same Wi-Fi network (e.g., your phone testing the P2P connection).
    host: true,
    
    // Default port for Vite
    port: 5173,
    
    // Fails immediately if port 5173 is already in use
    strictPort: true,

    // Proxy settings (Optional but recommended)
    // If you run the Cloudflare Worker locally (e.g., on port 8787 using Wrangler),
    // you can proxy API requests to avoid CORS issues during local development.
    /*
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
        secure: false,
      },
      '/signal': {
        target: 'ws://127.0.0.1:8787',
        ws: true,
      }
    }
    */
  },

  // 3. Build Configuration
  build: {
    // When building for production, output the files to a 'dist' folder in the project root
    outDir: '../dist',
    
    // Clear the 'dist' folder before every build
    emptyOutDir: true,
    
    // Use modern JavaScript features for optimal performance
    target: 'esnext',

    // Rollup options for advanced bundling (Optional but good for clean structures)
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'frontend/index.html'),
      },
      output: {
        // Keeps our bundled files organized
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      }
    }
  }
});