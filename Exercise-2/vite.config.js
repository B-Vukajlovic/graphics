import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    watch: {
      usePolling: true, // Force polling if file watching is broken
    },
    port: 5173, // Or whatever port you're using
    strictPort: true, // Fail if the port is taken, so we know it's the right server
  },
})