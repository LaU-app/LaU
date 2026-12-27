/** Sesión reactiva. AuthService sigue siendo quien lee y escribe el almacenamiento. */
import { reactive, readonly } from 'vue'
import { AuthService } from '@/services/auth'
import { cerrarTiempoReal } from '@/services/tiempoReal'
import { vincularCuenta } from './useFeed'

const sesion = reactive({ autenticado: false, user: null })

export function sincronizarSesion() {
  const autenticado = AuthService.isAuthenticated()
  const user = autenticado ? AuthService.getUser() : null
  if (sesion.user?.id !== user?.id) {
    // Al salir se corta la conexión; al cambiar de cuenta, cada módulo suelta su canal privado (evento lau-cuenta)
    if (sesion.user && !user) cerrarTiempoReal()
    vincularCuenta(user?.id ?? 0)
    window.dispatchEvent(new CustomEvent('lau-cuenta', { detail: { id: user?.id ?? null } }))
  }
  sesion.autenticado = autenticado
  sesion.user = user
}

sincronizarSesion()
window.addEventListener('study-account-changed', sincronizarSesion)
window.addEventListener('lau-perfil', sincronizarSesion)
window.addEventListener('storage', (e) => ['auth_token', 'user'].includes(e.key) && sincronizarSesion())

export const useSesion = () => readonly(sesion)

/**
 * La versión más nueva de una persona. Un hilo ya cargado guarda la foto que tenía su autora o autor en ese momento;
 * si sos vos, manda la de tu sesión, así un cambio de foto se ve al instante en publicaciones, respuestas y mensajes.
 */
export function personaActual(user) {
  const yo = sesion.user
  if (!user || !yo || user === yo || Number(user.id) !== Number(yo.id) || !('retrato' in yo)) return user
  return { ...user, name: yo.name, username: yo.username, imagen: yo.imagen, imagen_url: yo.imagen_url, retrato: yo.retrato }
}
