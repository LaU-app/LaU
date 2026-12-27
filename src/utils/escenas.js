/** Momentos que cruzan toda la pantalla: cambiar de tema, entrar en enfoque, mandar algo al carrito. */
import { CURVAS, RESORTE, animar, movimientoReducido, saltar } from './movimiento'
import { lluvia } from './particulas'

const centro = (origen) => {
  if (Number.isFinite(origen?.clientX) && origen.clientX) return [origen.clientX, origen.clientY]
  const r = (origen?.currentTarget ?? origen)?.getBoundingClientRect?.()
  return r ? [r.left + r.width / 2, r.top + r.height / 2] : [window.innerWidth / 2, window.innerHeight / 3]
}

/** El tema nuevo se abre en círculo desde donde se tocó y después llueven stickers, como en la página de Ana */
export async function ondaDeTema(origen, aplicar, stickers) {
  const [x, y] = centro(origen)
  if (movimientoReducido() || !document.startViewTransition) {
    aplicar()
    lluvia({ stickers })
    return
  }
  const cambio = document.startViewTransition(aplicar)
  await cambio.ready.catch(() => {})
  const radio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(0.65, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' })
  setTimeout(() => lluvia({ stickers }), 220)
}

/** Un círculo de color crece desde el botón hasta cubrir la pantalla; `cambiar` ocurre cuando ya la tapó */
export function inundar(origen, color, cambiar) {
  if (movimientoReducido() || !document.body.animate) return cambiar()
  const [x, y] = centro(origen), lado = 2 * Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:${x - lado / 2}px;top:${y - lado / 2}px;width:${lado}px;height:${lado}px;border-radius:50%;background:${color};z-index:9000;pointer-events:none`
  document.body.append(el)
  const crece = el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' })
  let hecho = false
  const seguir = () => {
    if (hecho) return
    hecho = true
    cambiar()
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 120, easing: 'ease', fill: 'forwards' }).onfinish = () => el.remove()
    setTimeout(() => el.remove(), 900)
  }
  crece.onfinish = seguir
  setTimeout(seguir, 620)
}

/** Una copia de la imagen viaja en arco hasta su destino, que acusa el golpe */
export function volarA(origen, destino) {
  const img = origen?.querySelector?.('img') ?? origen, a = img?.getBoundingClientRect?.(), b = destino?.getBoundingClientRect?.()
  if (movimientoReducido() || !a?.width || !b?.width) return
  const caja = document.createElement('div'), copia = img.tagName === 'IMG' ? img.cloneNode() : document.createElement('span')
  const lado = Math.min(110, a.width)
  caja.style.cssText = `position:fixed;left:${a.left + a.width / 2 - lado / 2}px;top:${a.top + a.height / 2 - lado / 2}px;z-index:9500;pointer-events:none`
  copia.style.cssText = `display:block;width:${lado}px;height:${lado}px;object-fit:cover;border-radius:22px;background:#8a2be2;box-shadow:0 16px 30px -8px rgba(11,6,28,.5)`
  copia.removeAttribute('loading')
  caja.append(copia)
  document.body.append(caja)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), T = 620
  caja.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: T, easing: 'cubic-bezier(0.45, 0, 0.6, 1)', fill: 'forwards' })
  const fin = copia.animate([{ transform: 'translateY(0) scale(1) rotate(0)' }, { transform: `translateY(${Math.min(-70, dy * 0.45 - 70)}px) scale(0.86) rotate(${dx > 0 ? 14 : -14}deg)`, offset: 0.38, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' }, { transform: `translateY(${dy}px) scale(0.16) rotate(${dx > 0 ? 40 : -40}deg)` }], { duration: T, easing: CURVAS.sale, fill: 'forwards' })
  const llegar = () => { if (!caja.isConnected) return; caja.remove(); animar(destino, [{ transform: 'scale(1)' }, { transform: 'scale(1.42) rotate(-10deg)', offset: 0.18 }, { transform: 'none' }], { ...RESORTE.salto }) }
  fin.onfinish = llegar
  setTimeout(llegar, T + 200)
}

/** El icono del carrito que se ve ahora: en la barra del Marketplace, en el menú lateral o en la cabecera */
export const carritoALaVista = () => [...document.querySelectorAll('[data-icono="carrito"], [data-carrito]')].find((el) => el.offsetParent && el.getBoundingClientRect().width) ?? null

/** v-marca: el fondo o la línea de lo elegido viaja entre opciones en vez de saltar. v-marca:linea | v-marca:pastilla */
export const marca = {
  mounted(el, { arg }) {
    const i = document.createElement('i')
    i.className = `marca-viva es-${arg ?? 'linea'}`
    i.setAttribute('aria-hidden', 'true')
    el.classList.add('con-marca')
    el.append(i)
    el._marca = i
    poner(el)
    if (typeof ResizeObserver !== 'undefined') (el._medidor = new ResizeObserver(() => poner(el))).observe(el)
  },
  updated: (el) => requestAnimationFrame(() => poner(el)),
  unmounted: (el) => el._medidor?.disconnect(),
}
function poner(el) {
  const i = el._marca, a = el.querySelector(':scope > :is([aria-selected="true"], [aria-pressed="true"], [aria-checked="true"])')
  if (!i) return
  if (!i.isConnected) el.append(i)
  const antes = i.dataset.x
  i.style.opacity = a?.offsetWidth ? '1' : '0'
  if (!a?.offsetWidth) return
  if (antes === undefined) { i.style.transition = 'none'; requestAnimationFrame(() => (i.style.transition = '')) }
  i.dataset.x = a.offsetLeft
  i.style.width = `${a.offsetWidth}px`
  i.style.transform = `translateX(${a.offsetLeft}px)`
  if (el.classList.contains('es-pastilla-alta') || i.classList.contains('es-pastilla')) { i.style.top = `${a.offsetTop}px`; i.style.height = `${a.offsetHeight}px` }
  // En una fila que se desliza, lo elegido queda a la vista
  if (antes !== undefined && el.scrollWidth > el.clientWidth + 4) el.scrollTo({ left: a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2, behavior: movimientoReducido() ? 'auto' : 'smooth' })
}
export { saltar }
