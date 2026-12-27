/** Mensajes y avisos sin leer. Una sola consulta periódica para toda la app (antes cada cabecera tenía la suya). */
import { reactive, readonly } from 'vue'
import { api } from '@/services/api'
import { useSesion } from './useSesion'

const contadores = reactive({ mensajes: 0, avisos: 0 })
const sesion = useSesion()
let reloj = null
let ultimo = 0

export async function refrescarContadores() {
  if (!sesion.autenticado || document.hidden) return
  ultimo = Date.now()
  const [chat, avisos] = await Promise.allSettled([api.get('/chat/unread-count'), api.get('/notifications/count')])
  if (chat.status === 'fulfilled') contadores.mensajes = Number(chat.value.data?.count) || 0
  if (avisos.status === 'fulfilled') contadores.avisos = Number(avisos.value.data?.count ?? avisos.value.data?.data?.count ?? avisos.value.data?.unread_count) || 0
}

export function iniciarContadores() {
  if (reloj) return
  refrescarContadores()
  reloj = setInterval(refrescarContadores, 30000)
  document.addEventListener('visibilitychange', () => !document.hidden && Date.now() - ultimo > 10000 && refrescarContadores())
  window.addEventListener('pushNotificationReceived', refrescarContadores)
  window.addEventListener('lau-cuenta', () => {
    Object.assign(contadores, { mensajes: 0, avisos: 0 })
    refrescarContadores()
  })
}

export const ponerMensajes = (n) => (contadores.mensajes = Math.max(0, n))
export const ponerAvisos = (n) => (contadores.avisos = Math.max(0, n))
export const useContadores = () => readonly(contadores)
