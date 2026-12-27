/**
 * Hora y batería legibles en el teléfono: la app pasa por debajo de la barra de estado, así que sus iconos se ponen claros u
 * oscuros según el color que haya arriba (la tapa del perfil, el cielo de Enfoque, el podio), no solo según el tema.
 */
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

/** ¿Lo que se ve en el borde de arriba es oscuro? null si no hay un color sólido y decide el tema */
export function arribaEsOscuro(doc = document) {
  for (const el of doc.elementsFromPoint(window.innerWidth / 2, 8)) {
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number)
    if (a > 0.85) return r * 0.299 + g * 0.587 + b * 0.114 < 140
  }
  return null
}
let espera = null, puesto = null
export function ajustarBarra(ms = 0) {
  if (!Capacitor.isNativePlatform()) return
  clearTimeout(espera)
  espera = setTimeout(() => {
    const oscuro = arribaEsOscuro() ?? document.documentElement.classList.contains('ion-palette-dark')
    if (oscuro === puesto) return
    puesto = oscuro
    StatusBar.setStyle({ style: oscuro ? Style.Dark : Style.Light }).catch(() => (puesto = null))
  }, ms)
}
/** Se vuelve a mirar cuando algo pudo cambiar arriba: otra pantalla, un toque o el final de un desplazamiento */
export function cuidarBarra(router) {
  if (!Capacitor.isNativePlatform()) return
  router.afterEach(() => ajustarBarra(700))
  document.addEventListener('pointerup', () => ajustarBarra(900), { passive: true })
  document.addEventListener('ionScrollEnd', () => ajustarBarra(60))
  ajustarBarra(900)
}
