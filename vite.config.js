import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],

    // Dev server proxy — avoids CORS issues during local development
    server: {
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:5000',
                changeOrigin: true,
            },
        },
    },

    // Production build options
    build: {
        outDir: 'dist',
        sourcemap: false,              // disable source maps in prod
        chunkSizeWarningLimit: 1000,   // Three.js chunks are large — suppress warning
        rollupOptions: {
            output: {
                // Split vendor libraries into separate chunks for better caching
                manualChunks: {
                    'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
                    'react-vendor': ['react', 'react-dom'],
                },
            },
        },
    },
})
