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
      strictPort: true,
      hmr: {
        host: 'localhost',
        port: 3000,
        protocol: 'ws',
      },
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
    build: {
      // Keep the initial JS payload small. Public routes (landing/login) should
      // not have to download Leaflet, Recharts, socket.io etc. up-front.
      target: 'es2020',
      cssCodeSplit: true,
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('react-router')) return 'vendor-react'
            if (/[\\/]react[\\/]|[\\/]react-dom[\\/]|[\\/]scheduler[\\/]/.test(id)) return 'vendor-react'
            if (id.includes('framer-motion')) return 'vendor-motion'
            if (id.includes('i18next')) return 'vendor-i18n'
            if (id.includes('lucide-react')) return 'vendor-icons'
            if (id.includes('leaflet')) return 'vendor-map'
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts'
            if (id.includes('@radix-ui')) return 'vendor-radix'
            if (id.includes('axios') || id.includes('socket.io')) return 'vendor-net'
            if (
              id.includes('clsx') ||
              id.includes('class-variance-authority') ||
              id.includes('tailwind-merge') ||
              id.includes('date-fns')
            ) {
              return 'vendor-utils'
            }
            return undefined
          },
        },
      },
    },
  }
})
