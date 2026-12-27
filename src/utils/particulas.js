/**
 * Motor de partículas: un solo canvas encima de la app, que existe mientras hay algo volando.
 * lluvia(): caen stickers girando, como al cambiar de tema · estallar(): salen disparados desde un punto.
 */
import { STICKERS, imagenSticker } from './stickers'
import { movimientoReducido } from './movimiento'

const COLORES = ['#8a2be2', '#0054e9', '#2dd55b', '#ff6b35', '#ffd23f', '#ff5c8a']
const azar = (a, b) => a + Math.random() * (b - a)
const TOPE = 5200 // ms: en un equipo muy lento la lluvia se corta, no se arrastra
let lienzo = null, ctx = null, vivas = [], antes = 0, nacio = 0, lentos = 0

function abrir() {
  if (lienzo) return (nacio = performance.now())
  lienzo = document.createElement('canvas')
  lienzo.setAttribute('aria-hidden', 'true')
  lienzo.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99990'
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  lienzo.width = window.innerWidth * dpr
  lienzo.height = window.innerHeight * dpr
  ctx = lienzo.getContext('2d')
  if (!ctx) { lienzo = null; vivas = []; return } // sin canvas no hay festejo, pero la acción sigue
  ctx.scale(dpr, dpr)
  document.body.append(lienzo)
  antes = nacio = performance.now()
  lentos = 0
  requestAnimationFrame(paso)
}
function paso(ahora) {
  if (!lienzo) return
  const dt = Math.min(0.06, (ahora - antes) / 1000), alto = window.innerHeight
  if (ahora - antes > 45 && ++lentos === 8) vivas = vivas.filter((_, i) => i % 2) // cuesta dibujarlas: la mitad alcanza
  if (ahora - nacio > TOPE) vivas.forEach((p) => (p.vida = Math.min(p.vida, p.edad + 0.25)))
  antes = ahora
  ctx.clearRect(0, 0, window.innerWidth, alto)
  vivas = vivas.filter((p) => {
    if ((p.espera -= dt) > 0) return ahora - nacio < TOPE
    p.vy += p.peso * dt
    p.vx *= 1 - p.aire * dt
    if (p.tope) p.vy = Math.min(p.vy, p.tope)
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.giro += p.vg * dt
    p.edad += dt
    const ve = p.edad > p.vida - 0.25 ? Math.max(0, (p.vida - p.edad) / 0.25) : 1
    if (!ve || p.y > alto + 90) return false
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.giro)
    ctx.globalAlpha = ve
    const t = p.tam * Math.min(1, 0.3 + p.edad * 6)
    if (p.img) p.img.complete && p.img.naturalWidth && ctx.drawImage(p.img, -t / 2, -t / 2, t, t)
    else {
      ctx.fillStyle = p.color
      ctx.scale(1, Math.cos(p.edad * p.volteo)) // el papelito se voltea en el aire
      if (p.redondo) { ctx.beginPath(); ctx.arc(0, 0, t / 2, 0, 7); ctx.fill() } else ctx.fillRect(-t / 2, -t / 3, t, t / 1.5)
    }
    ctx.restore()
    return true
  })
  if (vivas.length) requestAnimationFrame(paso)
  else { lienzo.remove(); lienzo = ctx = null }
}
const LAU = ['estrella', 'corazon', 'rayo', 'flor', 'luna', 'arcoiris', 'cerezas', 'nota', 'pupusa', 'torogoz', 'birrete', 'foco', 'lapiz', 'sol']

export function lluvia({ stickers = LAU, cantidad = 26 } = {}) {
  if (movimientoReducido() || document.hidden) return
  const ids = stickers.filter((s) => STICKERS[s] || /^(https?|blob):/.test(s))
  const L = ids.length ? ids : LAU
  L.forEach(imagenSticker)
  abrir()
  for (let i = 0; i < cantidad; i++) {
    vivas.push({ img: imagenSticker(L[i % L.length]), x: (0.03 + ((i * 0.618 + azar(0, 0.05)) % 1) * 0.94) * window.innerWidth, // repartidos: nunca caen encimados
      y: azar(-140, -50), vx: azar(-46, 46), vy: azar(60, 220), peso: 560, tope: azar(430, 780), aire: 0.1, giro: azar(-0.7, 0.7), vg: azar(-3.2, 3.2), tam: azar(34, 62), edad: 0, vida: 6, espera: azar(0, 1.1) })
  }
}
export function estallar(origen, { stickers = [], cantidad = 18, fuerza = 1, papelitos = true } = {}) {
  if (movimientoReducido() || !origen) return
  const r = origen.getBoundingClientRect ? origen.getBoundingClientRect() : { left: origen.x, top: origen.y, width: 0, height: 0 }
  const x = r.left + r.width / 2, y = r.top + r.height / 2
  abrir()
  const base = { peso: 1150, aire: 1.5, edad: 0, espera: 0 }
  if (papelitos) for (let i = 0; i < cantidad; i++) { const a = azar(-Math.PI * 0.95, -Math.PI * 0.05), v = azar(210, 560) * fuerza; vivas.push({ ...base, color: COLORES[i % 6], redondo: i % 3 === 0, volteo: azar(5, 13), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, giro: azar(0, 6), vg: azar(-9, 9), tam: azar(6, 12), vida: azar(0.7, 1.15) }) }
  stickers.forEach((s) => { const a = azar(-Math.PI * 0.86, -Math.PI * 0.14), v = azar(330, 600) * fuerza; vivas.push({ ...base, img: imagenSticker(s), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, giro: 0, vg: azar(-5, 5), tam: azar(28, 42), vida: azar(0.95, 1.35) }) })
}
