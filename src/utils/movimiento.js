/**
 * Movimiento de LaU. Solo transform y opacity, siempre cancelable, y ninguna acción espera a que termine.
 */
export const movimientoReducido = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/** Mismos valores que los tokens --lau-t-* y --lau-curva/asiento/desliza */
export const TIEMPO = { toque: 140, cambio: 240, menu: 300, entrada: 400 }
export const CURVAS = { sale: 'cubic-bezier(0.2, 0.8, 0.2, 1)', asienta: 'cubic-bezier(0.22, 1.18, 0.36, 1)', desliza: 'cubic-bezier(0.32, 0.72, 0, 1)' }
const CURVA = CURVAS.sale
const ASIENTO = CURVAS.asienta

/* ---- Resortes ---- un muelle real muestreado a una curva linear(): rebota lo justo y cada pieza se siente con peso */
const conLineal = typeof CSS !== 'undefined' && CSS.supports?.('transition-timing-function', 'linear(0, 1)')
function muelle(rigidez, freno, respaldo) {
  const w = Math.sqrt(rigidez), z = Math.min(0.98, freno / (2 * w)), wd = w * Math.sqrt(1 - z * z)
  const duration = Math.round((Math.log(260) / (z * w)) * 1000)
  const punto = (t) => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))
  const easing = conLineal ? `linear(${Array.from({ length: 41 }, (_, i) => (i === 40 ? 1 : +punto((i / 40) * (duration / 1000)).toFixed(3))).join(', ')})` : respaldo
  return { duration, easing }
}
/** firme: controles · salto: piezas que llegan · suave: superficies grandes */
export const RESORTE = {
  firme: muelle(620, 34, CURVAS.sale),
  salto: muelle(360, 19, CURVAS.asienta),
  suave: muelle(210, 24, CURVAS.desliza),
}
/** Anima con un resorte desde un estado hasta el natural del elemento */
export const saltar = (el, desde, { con = 'salto', delay = 0, hasta = { transform: 'none', opacity: 1 } } = {}) => animar(el, [desde, hasta], { ...RESORTE[con], delay })

export function animar(el, cuadros, opciones) {
  if (!el?.animate || movimientoReducido()) return null
  return el.animate(cuadros, { easing: CURVA, fill: 'backwards', ...opciones })
}

/** Lleva un elemento desde el rectángulo de origen hasta donde ya está (FLIP). */
export function viajar(el, origen, { duration = 380, easing = CURVA, escalar = true } = {}) {
  if (!el || !origen) return null
  const destino = el.getBoundingClientRect()
  if (!destino.width || !origen.width) return null
  const dx = origen.left + origen.width / 2 - (destino.left + destino.width / 2)
  const dy = origen.top + origen.height / 2 - (destino.top + destino.height / 2)
  const escala = escalar ? Math.max(origen.width / destino.width, origen.height / destino.height) : 1
  return animar(el, [{ transform: `translate(${dx}px, ${dy}px) scale(${escala})` }, { transform: 'none' }], { duration, easing })
}

/**
 * Una caja crece desde donde está hasta ocupar el panel: se abre el recorte y el contenido llega desde su lugar.
 * ancla: { desde: rectángulo, hasta: elemento } mantiene quieta esa pieza en el primer cuadro (el avatar de quien escribe).
 */
export function desplegar(panel, origen, { duration = TIEMPO.cambio, contenido = null, ancla = null, radio = 14 } = {}) {
  if (!panel || !origen) return null
  const p = panel.getBoundingClientRect()
  const borde = (n) => `${Math.max(0, Math.round(n))}px`
  const desde = `inset(${borde(origen.top - p.top)} ${borde(p.right - origen.right)} ${borde(p.bottom - origen.bottom)} ${borde(origen.left - p.left)} round ${radio}px)`
  const fin = ancla?.hasta?.getBoundingClientRect()
  const [dx, dy] = fin ? [ancla.desde.left - fin.left, ancla.desde.top - fin.top] : [0, contenido ? Math.min(origen.top - contenido.getBoundingClientRect().top, p.height * 0.6) : 0]
  if (contenido) animar(contenido, [{ transform: `translate(${Math.round(dx)}px, ${Math.round(dy)}px)` }, { transform: 'none' }], { duration, easing: CURVAS.desliza })
  return animar(panel, [{ clipPath: desde }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration, easing: CURVAS.desliza })
}

/** El panel se abre en círculo desde un botón redondo */
export function abrirEnCirculo(panel, origen) {
  const p = panel.getBoundingClientRect(), x = origen.left + origen.width / 2 - p.left, y = origen.top + origen.height / 2 - p.top
  const lejos = Math.hypot(Math.max(x, p.width - x), Math.max(y, p.height - y))
  return animar(panel, [{ clipPath: `circle(${origen.width / 2}px at ${x}px ${y}px)` }, { clipPath: `circle(${lejos}px at ${x}px ${y}px)` }], { duration: 430, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' })
}

/** Un hilo recién publicado se asienta arriba del feed y los demás le hacen lugar. No mueve el scroll. */
export function asentarHilo(nuevo) {
  if (!nuevo) return
  const alto = nuevo.getBoundingClientRect().height
  animar(nuevo, [{ opacity: 0, transform: 'translateY(-34px) scale(0.95)' }, { opacity: 1, transform: 'translateY(3px) scale(1.004)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 380 })
  let el = nuevo.nextElementSibling
  for (let i = 0; el && i < 5; i++, el = el.nextElementSibling) animar(el, [{ transform: `translateY(${-alto}px)` }, { transform: 'none' }], { duration: TIEMPO.menu, easing: CURVAS.desliza })
}

/**
 * Las piezas del perfil salen de atrás del retrato hacia su lugar, giran un poco de más y se asientan, una tras otra.
 * centro: rectángulo del retrato; cada pieza parte de un punto entre él y su destino.
 */
export function asentar(piezas, { duration = 360, desfase = 45, retraso = 70, centro = null } = {}) {
  return [...piezas].map((el, i) => {
    const r = el.getBoundingClientRect()
    const dx = centro ? (centro.left + centro.width / 2 - (r.left + r.width / 2)) * 0.5 : 0
    const dy = centro ? (centro.top + centro.height / 2 - (r.top + r.height / 2)) * 0.35 : -14
    const giro = dx > 0 ? 24 : -24
    return animar(el, [
      { opacity: 0, transform: `translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(0.6)` },
      { opacity: 1, transform: `translate(${-dx * 0.05}px, -5px) rotate(${-giro * 0.2}deg) scale(1.05)`, offset: 0.68 },
      { opacity: 1, transform: 'none' },
    ], { duration, delay: retraso + i * desfase, easing: CURVA })
  }).filter(Boolean)
}

/** Secuencia corta de entrada: cada bloque sube y aparece apenas después del anterior. El texto se lee desde el inicio. */
export function revelar(els, { duration = TIEMPO.cambio + 40, desfase = 45, desde = 'translateY(14px)' } = {}) {
  return [...els].map((el, i) => animar(el, [{ opacity: 0.25, transform: desde }, { opacity: 1, transform: 'none' }], { duration, delay: i * desfase })).filter(Boolean)
}
/** Cambio de paso o de contenido: entra desde el lado hacia el que se avanza (1) o se vuelve (-1). */
export const entrarDesde = (el, sentido = 1, { distancia = 28, duration = TIEMPO.cambio } = {}) =>
  animar(el, [{ opacity: 0, transform: `translateX(${sentido * distancia}px)` }, { opacity: 1, transform: 'none' }], { duration, easing: CURVAS.desliza })
/** Algo nuevo que aparece en su lugar: adjuntos, resultados, estados vacíos. */
export const aparecer = (el, { duration = TIEMPO.cambio } = {}) =>
  animar(el, [{ opacity: 0, transform: 'translateY(8px) scale(0.985)' }, { opacity: 1, transform: 'none' }], { duration })

/* Avatar que se tocó, para que el perfil lo reciba en su lugar. Caduca: una entrada directa no lo hereda. */
let salida = null
export function recordarAvatar(el, usuario) {
  const foto = el?.querySelector?.('[data-retrato]') ?? el
  if (foto?.getBoundingClientRect) salida = { rect: foto.getBoundingClientRect(), usuario, hasta: performance.now() + 1500 }
}
export function tomarAvatar(usuario) {
  const actual = salida
  salida = null
  return actual && actual.usuario === usuario && performance.now() < actual.hasta ? actual.rect : null
}

/* ---- Entre pantallas ---- */
/** signo: hacia qué lado de la barra se viaja (pestañas) · caja: tarjeta que se tocó, de la que crece la pantalla */
const viaje = { signo: 0, caja: null }
export const fijarRumbo = (signo) => (viaje.signo = Math.sign(signo))
/** Se llama al tocar una tarjeta: la pantalla que abre nace de ella y, al volver, se encoge de nuevo hasta ahí */
export function recordarCaja(el, clave) {
  if (el?.getBoundingClientRect) viaje.caja = { rect: el.getBoundingClientRect(), clave, hasta: performance.now() + 1200 }
}
const recorte = (r, p, radio) => `inset(${[r.top - p.top, p.right - r.right, p.bottom - r.bottom, r.left - p.left].map((n) => `${Math.max(0, Math.round(n))}px`).join(' ')} round ${radio}px)`
const ENTERO = 'inset(0px 0px 0px 0px round 0px)'

export function transicionPagina(createAnimation) {
  return (_base, { enteringEl, leavingEl, direction }) => {
    const total = createAnimation()
    const entra = createAnimation().addElement(enteringEl).beforeRemoveClass('ion-page-invisible')
    const sale = leavingEl ? createAnimation().addElement(leavingEl) : null
    const { signo, caja } = viaje
    viaje.signo = 0
    if (movimientoReducido()) {
      total.addAnimation(entra.duration(0).fromTo('opacity', 1, 1))
      if (sale) total.addAnimation(sale.duration(0).fromTo('opacity', 1, 1))
      return total
    }
    const limpiar = ['opacity', 'transform', 'clip-path', 'transform-origin']
    if (signo) {
      // Pestañas: las pantallas están una al lado de la otra, en el orden de la barra
      entra.duration(320).easing(CURVAS.desliza).keyframes([{ offset: 0, opacity: '0', transform: `translate3d(${signo * 26}%, 0, 0) scale(0.97)` }, { offset: 0.45, opacity: '1' }, { offset: 1, opacity: '1', transform: 'translate3d(0, 0, 0) scale(1)' }]).afterClearStyles(limpiar)
      sale?.duration(260).easing(CURVAS.desliza).keyframes([{ offset: 0, opacity: '1', transform: 'translate3d(0, 0, 0) scale(1)' }, { offset: 1, opacity: '0', transform: `translate3d(${signo * -18}%, 0, 0) scale(0.97)` }]).afterClearStyles(limpiar)
    } else if (direction === 'back') {
      // Volver: la pantalla se encoge hasta la tarjeta de donde salió, si sigue a la vista
      const tarjeta = caja?.clave && enteringEl.querySelector(`[data-caja="${CSS.escape(caja.clave)}"]`)
      const r = tarjeta?.getBoundingClientRect(), p = leavingEl?.getBoundingClientRect()
      const vuelve = r?.width && p && r.bottom > p.top + 40 && r.top < p.bottom - 40
      entra.duration(300).easing(CURVAS.desliza).keyframes([{ offset: 0, transform: 'scale(0.955)', opacity: '0.7' }, { offset: 1, transform: 'scale(1)', opacity: '1' }]).afterClearStyles(limpiar)
      sale?.duration(300).easing(CURVAS.desliza).keyframes(vuelve
        ? [{ offset: 0, clipPath: ENTERO, opacity: '1' }, { offset: 0.7, opacity: '1' }, { offset: 1, clipPath: recorte(r, p, 22), opacity: '0' }]
        : [{ offset: 0, transform: 'translate3d(0, 0, 0)', opacity: '1' }, { offset: 1, transform: 'translate3d(34%, 0, 0)', opacity: '0' }]).afterClearStyles(limpiar)
    } else {
      const p = enteringEl.parentElement?.getBoundingClientRect()
      const nace = caja && performance.now() < caja.hasta && p?.width
      entra.duration(nace ? 380 : 320).easing(CURVAS.desliza).keyframes(nace
        ? [{ offset: 0, clipPath: recorte(caja.rect, p, 22), opacity: '0.2', transform: `translate3d(0, ${Math.round((caja.rect.top - p.top) * 0.18)}px, 0)` }, { offset: 0.3, opacity: '1' }, { offset: 1, clipPath: ENTERO, opacity: '1', transform: 'translate3d(0, 0, 0)' }]
        : [{ offset: 0, opacity: '0', transform: 'translate3d(30%, 0, 0)' }, { offset: 0.5, opacity: '1' }, { offset: 1, opacity: '1', transform: 'translate3d(0, 0, 0)' }]).afterClearStyles(limpiar)
      sale?.duration(300).easing(CURVAS.desliza).keyframes([{ offset: 0, transform: 'scale(1)', opacity: '1' }, { offset: 1, transform: 'scale(0.945)', opacity: '0.35' }]).afterClearStyles(limpiar)
      if (!nace) viaje.caja = null
    }
    total.addAnimation(entra)
    if (sale) total.addAnimation(sale)
    return total
  }
}

/* ---- Al aparecer ---- v-asoma: cada tarjeta llega con un resorte la primera vez que se ve, en cascada con sus vecinas */
let mirador = null
const pendientes = new WeakMap()
function atender(entradas) {
  entradas.filter((e) => e.isIntersecting).forEach((e, i) => {
    const el = e.target, op = pendientes.get(el) ?? {}
    mirador.unobserve(el)
    el.style.opacity = ''
    animar(el, [{ opacity: 0, transform: op.desde ?? 'translateY(38px) scale(0.955)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { ...RESORTE.suave, delay: Math.min(i, 7) * 55 })
  })
}
export const asoma = {
  mounted(el, { value }) {
    if (value === false || movimientoReducido() || typeof IntersectionObserver === 'undefined' || !el.animate) return
    mirador ??= new IntersectionObserver(atender, { rootMargin: '0px 0px -4% 0px' })
    pendientes.set(el, value && typeof value === 'object' ? value : {})
    el.style.opacity = '0'
    mirador.observe(el)
    // Si nadie la mira (pantalla oculta, navegador raro), el contenido se ve igual
    setTimeout(() => { if (el.style.opacity === '0' && el.getBoundingClientRect().top < window.innerHeight) el.style.opacity = '' }, 1500)
  },
  unmounted: (el) => mirador?.unobserve(el),
}
