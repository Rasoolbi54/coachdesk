import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Vite settings for the React app.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // During development, any request to /api is forwarded to the Express
    // server on port 5000. So the frontend can just call "/api/...".
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
