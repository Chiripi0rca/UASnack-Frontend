import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/panel/',
  plugins: [react()],
  // Puerto fijo: el backend arma con él los enlaces de regreso al panel (PANEL_URL, por ejemplo al volver de Stripe)
  server: { port: 5174, strictPort: true },
  resolve: {
    // shared/ no tiene node_modules propio: así sus imports usan la misma copia que la app.
    // react-router-dom tiene que ser la misma copia o RutaProtegida no encuentra el router.
    // #113: laravel-echo y pusher-js los usa shared/tiempo-real/echo.js.
    dedupe: ['react', 'react-dom', 'react-router-dom', 'laravel-echo', 'pusher-js'],
    alias: {
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
    },
  },
})
