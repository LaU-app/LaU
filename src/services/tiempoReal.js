/**
 * Conexión de tiempo real (Laravel Echo). Se abre la primera vez que alguien la usa: quien solo
 * visita la bienvenida no abre un WebSocket. La clave de Pusher es pública por diseño.
 * En desarrollo, VITE_PUSHER_HOST apunta al servidor local (LaUapi/scripts/dev/pusher-local.mjs).
 */
import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { api, API_URL } from './api'

const env = import.meta.env
let echo = null

export function getEcho() {
  if (echo) return echo
  const host = env.VITE_PUSHER_HOST
  echo = new Echo({
    broadcaster: 'pusher',
    Pusher,
    key: env.VITE_PUSHER_KEY || 'dbc4b830fe504dac7663',
    cluster: env.VITE_PUSHER_CLUSTER || 'us2',
    ...(host
      ? { wsHost: host, wsPort: Number(env.VITE_PUSHER_PORT || 6001), forceTLS: false, enabledTransports: ['ws'], disableStats: true }
      : { forceTLS: true }),
    // El token se lee en cada suscripción: al cambiar de cuenta nunca se reutiliza el anterior.
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        const ruta = /^private-(study|mesa)\./.test(channel.name) ? '/realtime/auth' : '/chat/auth'
        api
          .post(`${API_URL}${ruta}`, { socket_id: socketId, channel_name: channel.name })
          .then((r) => callback(null, r.data))
          .catch((error) => callback(error, null))
      },
    }),
  })
  return echo
}

/** 'connected' | 'connecting' | 'unavailable' | ... */
export function alCambiarConexion(aviso) {
  const conexion = getEcho().connector.pusher.connection
  const manejar = ({ current }) => aviso(current)
  conexion.bind('state_change', manejar)
  aviso(conexion.state)
  return () => conexion.unbind('state_change', manejar)
}

/** Al cerrar sesión se corta la conexión: ningún canal privado sobrevive al cambio de cuenta. */
export function cerrarTiempoReal() {
  echo?.disconnect()
  echo = null
}

// studyRealtime.ts usa window.Echo
if (typeof window !== 'undefined' && !Object.getOwnPropertyDescriptor(window, 'Echo')) {
  Object.defineProperty(window, 'Echo', { configurable: true, get: getEcho, set: (v) => Object.defineProperty(window, 'Echo', { configurable: true, writable: true, value: v }) })
}
