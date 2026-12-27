/**
 * Los ojos del avatar siguen el dedo o el puntero y, si no pasa nada, vuelven a su mirada. Un solo oyente y un solo bucle
 * para todos; el bucle se duerme al llegar.
 *
 * El estado es el propio dibujo: cada cuadro se lee dónde está la pupila, se la acerca a su destino y su tamaño sale de esa
 * posición. Así nunca cruza el centro con el tamaño de los lados (ojo negro) ni arrastra cuentas de otro gesto.
 */
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { movimientoReducido } from '../movimiento'
import { radioPupila } from './dibujo'

const ALCANCE = { x: 46, y: 20 }
const mirones = new Map() // capa de ojos → hacia dónde mira, o null para volver a lo suyo
let dedo = null, reposo = 0, cuadro = 0, antes = 0

const par = (t) => t.split(',').map(Number)
/** Acerca la pupila a su destino. Devuelve true si todavía no llegó. */
export function moverPupila(ojo, destino, parte) {
  const [ox, oy] = par(ojo.dataset.ojo), [tx, ty] = destino ?? par(ojo.dataset.mira)
  let x = Number(ojo.getAttribute('cx')) - ox, y = Number(ojo.getAttribute('cy')) - oy
  const falta = Math.hypot(tx - x, ty - y) > 0.4
  x = falta ? x + (tx - x) * parte : tx
  y = falta ? y + (ty - y) * parte : ty
  ojo.setAttribute('cx', (ox + x).toFixed(2))
  ojo.setAttribute('cy', (oy + y).toFixed(2))
  ojo.setAttribute('r', radioPupila(x).toFixed(2))
  return falta
}
function paso(ahora) {
  const parte = 1 - Math.exp(-Math.min(50, ahora - antes) / 65)
  antes = ahora
  if (dedo) apuntar()
  let sigue = false
  for (const [el, destino] of mirones) for (const ojo of el.querySelectorAll('.pupila')) sigue = moverPupila(ojo, destino, parte) || sigue
  cuadro = sigue ? requestAnimationFrame(paso) : 0
}
function despertar() {
  if (cuadro || !mirones.size) return
  antes = performance.now() - 16
  cuadro = requestAnimationFrame(paso)
}
/** Hacia dónde mira cada uno, una vez por cuadro y siempre con la última posición del dedo */
function apuntar() {
  const [x, y] = dedo
  dedo = null
  for (const el of mirones.keys()) {
    const r = el.getBoundingClientRect()
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) continue
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.55), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 90)
    mirones.set(el, [(dx / d) * ALCANCE.x * k, (dy / d) * ALCANCE.y * k])
  }
}
function mirar(e) {
  dedo = [e.clientX, e.clientY]
  despertar()
  clearTimeout(reposo)
  reposo = setTimeout(() => { for (const el of mirones.keys()) mirones.set(el, null); despertar() }, 2600)
}
/** ojos: el dibujo de los ojos; al cambiar de gesto las pupilas son otras y retoman desde donde nacieron */
export function useMirada(ref, ojos) {
  let el = null
  const sumar = () => {
    if (ref.value === el) return despertar()
    const destino = mirones.get(el) ?? null
    mirones.delete(el)
    el = ref.value
    if (el) {
      mirones.set(el, destino)
      window.addEventListener('pointermove', mirar, { passive: true }) // repetirlo no lo duplica
    }
    despertar()
  }
  onMounted(() => {
    if (movimientoReducido()) return
    sumar()
    watch(ojos, sumar, { flush: 'post' })
  })
  onBeforeUnmount(() => {
    mirones.delete(el)
    if (mirones.size) return
    window.removeEventListener('pointermove', mirar)
    cancelAnimationFrame(cuadro)
    cuadro = 0
  })
}
