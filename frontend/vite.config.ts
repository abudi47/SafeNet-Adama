import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

/**
 * Local dev: leave VITE_API_URL empty so the app uses `/api` (same origin).
 * The dev server proxies `/api` and `/socket.io` to:
 *   VITE_DEV_API_PROXY (e.g. https://your-api.onrender.com) or http://localhost:5000
 * That avoids browser CORS when testing against a remote API.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devApiTarget =
    env.VITE_DEV_API_PROXY?.trim().replace(/\/$/, '') || 'http://localhost:5000'

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: devApiTarget,
          changeOrigin: true,
          secure: devApiTarget.startsWith('https:'),
        },
        '/socket.io': {
          target: devApiTarget,
          changeOrigin: true,
          ws: true,
          secure: devApiTarget.startsWith('https:'),
        },
      },
    },
  }
})
