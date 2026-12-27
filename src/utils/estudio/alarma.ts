/**
 * Aviso de fin de bloque en la web. Los navegadores frenan los relojes de una pestaña oculta hasta un minuto; el de un worker
 * no, así que él despierta a la página a tiempo. En el teléfono avisan las notificaciones locales de siempre.
 */
let reloj: Worker | null = null
let despertar: () => void = () => {}
function abrir() {
  if (reloj || typeof Worker === 'undefined' || typeof Blob === 'undefined' || !URL.createObjectURL) return
  try {
    const url = URL.createObjectURL(new Blob(['let t;onmessage=(e)=>{clearTimeout(t);if(e.data)t=setTimeout(()=>postMessage(1),Math.max(0,e.data-Date.now()))}'], { type: 'text/javascript' }))
    reloj = new Worker(url)
    URL.revokeObjectURL(url)
    reloj.onmessage = () => despertar()
  } catch { reloj = null }
}
export function programarAlarma(cuando: number | null, alDespertar: () => void) {
  despertar = alDespertar
  if (cuando) abrir()
  reloj?.postMessage(cuando ? cuando + 40 : null)
}
export function cerrarAlarma() { reloj?.terminate(); reloj = null }

export const permisoAvisos = (): NotificationPermission | 'sin-soporte' => (typeof Notification === 'undefined' ? 'sin-soporte' : Notification.permission)
/** Con varias pestañas abiertas, una sola avisa */
export function meTocaAvisar(marca: string) {
  try {
    if (localStorage.getItem('lau_estudio_aviso') === marca) return false
    localStorage.setItem('lau_estudio_aviso', marca)
  } catch { /* sin almacenamiento, avisa igual */ }
  return true
}
export function mostrarAviso(titulo: string, cuerpo: string) {
  if (permisoAvisos() !== 'granted' || document.visibilityState === 'visible') return
  try {
    const n = new Notification(titulo, { body: cuerpo, tag: 'lau-estudio', icon: '/icono-app.png' })
    n.onclick = () => { window.focus(); n.close() }
  } catch { /* Android web exige service worker: queda el timbre y el título */ }
}
/** El tiempo que falta en el título de la pestaña */
let original = ''
export function tituloPestana(texto: string | null) {
  if (typeof document === 'undefined') return
  if (texto) { if (!original) original = document.title; if (document.title !== texto) document.title = texto }
  else if (original) { document.title = original; original = '' }
}
