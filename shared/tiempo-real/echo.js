import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { leerToken } from '../auth/almacenSesion.js'

// Conexión de tiempo real con Laravel Reverb (#113). Reverb habla el protocolo de Pusher,
// por eso Echo usa pusher-js por debajo.
// Todos los canales son privados: Echo pide permiso a POST /api/v1/broadcasting/auth con el
// token de la sesión, y el backend decide quién escucha qué (routes/channels.php).
//
// Una sola conexión por token. Si cambia la sesión (otro usuario), se cierra la vieja y se abre otra.

let conexion = null
let tokenDeLaConexion = null

export function obtenerEcho() {
  const token = leerToken()
  if (!token) return null

  if (conexion && tokenDeLaConexion === token) return conexion
  conexion?.disconnect()

  const seguro = import.meta.env.VITE_REVERB_SCHEME === 'https'
  conexion = new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: import.meta.env.VITE_REVERB_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 80),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
    forceTLS: seguro,
    enabledTransports: seguro ? ['wss'] : ['ws'],
    authEndpoint: `${import.meta.env.VITE_API_URL}/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } },
  })
  tokenDeLaConexion = token

  return conexion
}

// Para cerrar sesión: corta la conexión para que no se quede escuchando con un token revocado.
export function desconectarEcho() {
  conexion?.disconnect()
  conexion = null
  tokenDeLaConexion = null
}
