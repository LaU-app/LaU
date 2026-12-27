/**
 * Objetos que se agarran, se lanzan, chocan entre sí y se quedan donde caen. Un solo bucle que duerme cuando todo está quieto.
 * Cada cuerpo: { el, x, y, giro, escala, hw, hh, r } en píxeles del contenedor: centro, medias y radio de choque.
 */
import { movimientoReducido } from './movimiento'

export function crearEscena(caja, { alSoltar = () => {}, alTocar = () => {}, alPulsar = () => {}, puedeGirar = () => false } = {}) {
  const cuerpos = new Map()
  let agarrado = null, id = 0, antes = 0
  const poner = (c) => (c.el.style.transform = `translate3d(${(c.x - c.hw).toFixed(1)}px, ${(c.y - c.hh).toFixed(1)}px, 0) rotate(${c.giro.toFixed(1)}deg) scale(${(c.escala * (c === agarrado ? 1.14 : 1)).toFixed(3)})`)
  /** Hasta dónde llega el centro de cada pieza; un texto largo puede asomarse un poco del borde */
  const limites = (c, W, H) => { const m = Math.min(c.hw * 0.62 * c.escala, W * 0.3), n = c.hh * 0.62 * c.escala; return [m, W - m, n, H - n] }
  const entre = (v, a, b) => Math.min(b, Math.max(a, v))
  const despertar = () => { if (!id) { antes = performance.now(); id = requestAnimationFrame(paso) } }

  function paso(ahora) {
    const dt = Math.min(0.032, (ahora - antes) / 1000), W = caja.clientWidth, H = caja.clientHeight
    antes = ahora
    let quieto = !agarrado
    const L = [...cuerpos.values()]
    for (const c of L) {
      if (c === agarrado) continue
      const [izq, der, arr, aba] = limites(c, W, H)
      if (c.casa) { // vuelve a su lugar con un resorte; si quedó guardado fuera del borde, al punto más cercano
        c.casa.x = entre(c.casa.x, izq, der)
        c.casa.y = entre(c.casa.y, arr, aba)
        c.vx += (c.casa.x - c.x) * 190 * dt - c.vx * 15 * dt
        c.vy += (c.casa.y - c.y) * 190 * dt - c.vy * 15 * dt
        c.vg += (c.casa.giro - c.giro) * 170 * dt - c.vg * 14 * dt
        if (Math.hypot(c.casa.x - c.x, c.casa.y - c.y) < 0.4 && Math.hypot(c.vx, c.vy) < 6) { Object.assign(c, c.casa, { vx: 0, vy: 0, vg: 0, casa: null }) }
      } else {
        const f = Math.exp(-3.4 * dt)
        c.vx *= f; c.vy *= f; c.vg *= f
      }
      c.x += c.vx * dt; c.y += c.vy * dt; c.giro += c.vg * dt
      if (c.x < izq) { c.x = izq; c.vx = Math.abs(c.vx) * 0.62; c.vg *= -0.6 } else if (c.x > der) { c.x = der; c.vx = -Math.abs(c.vx) * 0.62; c.vg *= -0.6 }
      if (c.y < arr) { c.y = arr; c.vy = Math.abs(c.vy) * 0.62 } else if (c.y > aba) { c.y = aba; c.vy = -Math.abs(c.vy) * 0.62 }
      if (c.casa || Math.hypot(c.vx, c.vy) > 5 || Math.abs(c.vg) > 3) quieto = false
    }
    // Empujones: el que viene rápido mueve al que está quieto
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]
      if (a !== agarrado && b !== agarrado && Math.hypot(a.vx - b.vx, a.vy - b.vy) < 30) continue
      if (a.casa || b.casa) continue
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, junto = (a.r * a.escala + b.r * b.escala) * 0.72
      if (d >= junto) continue
      const nx = dx / d, ny = dy / d, e = junto - d
      if (a !== agarrado) { a.x -= nx * e * 0.5; a.y -= ny * e * 0.5; a.vx -= nx * e * 9; a.vy -= ny * e * 9; a.vg -= (nx * 60 + ny * 20) * 0.6 }
      if (b !== agarrado) { b.x += nx * e * 0.5; b.y += ny * e * 0.5; b.vx += nx * e * 9; b.vy += ny * e * 9; b.vg += (nx * 60 + ny * 20) * 0.6 }
      quieto = false
    }
    L.forEach(poner)
    if (quieto) { id = 0; alSoltar() } else id = requestAnimationFrame(paso)
  }

  /* ---- Agarrar ---- un dedo mueve; el segundo dedo gira y agranda (solo al decorar) */
  const dedos = new Map()
  let previo = null
  const local = (e) => { const r = caja.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() } }
  function bajar(e) {
    const c = [...cuerpos.values()].find((q) => q.el.contains(e.target))
    if (!c || (agarrado && agarrado !== c && dedos.size !== 1)) return
    const p = local(e)
    dedos.set(e.pointerId, p)
    if (dedos.size === 2 && agarrado) { previo = medir(); return }
    agarrado = c
    Object.assign(c, { casa: null, vx: 0, vy: 0, vg: 0, dx: c.x - p.x, dy: c.y - p.y, huella: [p], movido: false, desde: p })
    c.el.setPointerCapture?.(e.pointerId)
    c.el.classList.add('esta-agarrado')
    alTocar(c)
    despertar()
  }
  const medir = () => { const [a, b] = [...dedos.values()]; return { d: Math.hypot(b.x - a.x, b.y - a.y) || 1, g: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI } }
  function mover(e) {
    if (!dedos.has(e.pointerId) || !agarrado) return
    const c = agarrado, p = local(e)
    dedos.set(e.pointerId, p)
    if (dedos.size === 2 && puedeGirar()) {
      const m = medir()
      c.escala = Math.min(2.2, Math.max(0.5, c.escala * (m.d / previo.d)))
      c.giro += m.g - previo.g
      previo = m
      return
    }
    if (!c.movido && Math.hypot(p.x - c.desde.x, p.y - c.desde.y) < 4) return
    c.movido = true
    c.x = p.x + c.dx
    c.y = p.y + c.dy
    c.huella = [...c.huella.slice(-5), p]
    if (!movimientoReducido()) { const a = c.huella.at(-2); if (a) c.giro += Math.max(-3, Math.min(3, (p.x - a.x) * 0.16)) } // se ladea al llevarlo
  }
  function subir(e) {
    if (!dedos.delete(e.pointerId) || !agarrado || dedos.size) return
    const c = agarrado, a = c.huella[0], b = c.huella.at(-1), dt = Math.max(0.016, (b.t - a.t) / 1000)
    if (c.movido && performance.now() - b.t < 80 && !movimientoReducido()) {
      const tope = (v) => Math.max(-1900, Math.min(1900, v))
      c.vx = tope((b.x - a.x) / dt); c.vy = tope((b.y - a.y) / dt); c.vg = Math.max(-420, Math.min(420, c.vx * 0.32))
    }
    agarrado = null
    c.el.classList.remove('esta-agarrado')
    if (!c.movido) alPulsar(c)
    despertar()
  }
  caja.addEventListener('pointerdown', bajar)
  caja.addEventListener('pointermove', mover)
  caja.addEventListener('pointerup', subir)
  caja.addEventListener('pointercancel', subir)

  return {
    cuerpos, despertar, poner,
    agregar(clave, cuerpo) { const c = { vx: 0, vy: 0, vg: 0, casa: null, giro: 0, escala: 1, ...cuerpo }; cuerpos.set(clave, c); poner(c); return c },
    quitar: (clave) => cuerpos.delete(clave),
    /** Manda cada pieza a su lugar; con movimiento reducido, de una vez */
    ordenar(casas) {
      for (const [clave, casa] of Object.entries(casas)) { const c = cuerpos.get(clave); if (!c) continue; if (movimientoReducido()) { Object.assign(c, casa); poner(c) } else c.casa = casa }
      despertar()
    },
    cerrar() {
      cancelAnimationFrame(id)
      id = 0
      for (const [t, f] of [['pointerdown', bajar], ['pointermove', mover], ['pointerup', subir], ['pointercancel', subir]]) caja.removeEventListener(t, f)
      cuerpos.clear()
    },
  }
}
