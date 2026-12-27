/**
 * Taller de stickers: arma un sticker con una foto, en el propio dispositivo. Todo se dibuja en un canvas; al servidor
 * solo sube el resultado. La foto se mueve, se acerca y se gira dentro de la forma, igual que la foto de perfil.
 */
export const LADO = 480
const AIRE = 34 // lugar para el borde
const UTIL = LADO - AIRE * 2

export const FORMAS = [
  { id: 'silueta', texto: 'Silueta' }, { id: 'mano', texto: 'A mano' }, { id: 'circulo', texto: 'Círculo' },
  { id: 'cuadro', texto: 'Cuadro' }, { id: 'corazon', texto: 'Corazón' }, { id: 'estrella', texto: 'Estrella' },
]
export const BORDES = [
  { id: '#ffffff', texto: 'blanco' }, { id: '#ffd535', texto: 'amarillo' }, { id: '#ff5c8a', texto: 'rosa' }, { id: '#8a2be2', texto: 'morado' },
  { id: '#0054e9', texto: 'azul' }, { id: '#2dd55b', texto: 'verde' }, { id: '#15121c', texto: 'negro' }, { id: '', texto: 'sin borde' },
]
export const EFECTOS = [{ id: 'normal', texto: 'Normal' }, { id: 'puntos', texto: 'Puntos' }, { id: 'gris', texto: 'Blanco y negro' }, { id: 'morado', texto: 'Dos tintas' }]
export const LIMITES = { min: 0.4, max: 5 }
export const ajustado = () => ({ x: 0, y: 0, escala: 1, giro: 0 })

const lienzo = (lado = LADO) => Object.assign(document.createElement('canvas'), { width: lado, height: lado })
const suelta = (id) => id === 'silueta' || id === 'mano'

/** Rectángulo que ocupan unos puntos */
export function cajaDe(puntos) {
  const xs = puntos.map((p) => p.x), ys = puntos.map((p) => p.y), x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, ancho: Math.max(...xs) - x, alto: Math.max(...ys) - y }
}
/** Rectángulo con algo dibujado; null si está vacío */
export function cajaVisible(datos, ancho, alto, umbral = 12) {
  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1
  for (let i = 3, n = 0; i < datos.length; i += 4, n++) {
    if (datos[i] <= umbral) continue
    const x = n % ancho, y = (n / ancho) | 0
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    y1 = y
  }
  return x1 < 0 ? null : { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 }
}
/** Cuánto se achica la foto para arrancar bien puesta: llena la forma, o entra completa si va recortada */
export function escalaBase(marco, forma) {
  const a = UTIL / marco.ancho, b = UTIL / marco.alto
  return suelta(forma) ? Math.min(a, b) : Math.max(a, b)
}
/** Del lienzo a la foto: sirve para que el trazo a mano quede pegado a lo que se dibujó */
export function aLaFoto(punto, { ajuste, marco, forma }) {
  const k = escalaBase(marco, forma) * ajuste.escala, g = (-ajuste.giro * Math.PI) / 180
  const dx = punto.x - LADO / 2 - ajuste.x, dy = punto.y - LADO / 2 - ajuste.y
  return { x: (dx * Math.cos(g) - dy * Math.sin(g)) / k + marco.x + marco.ancho / 2, y: (dx * Math.sin(g) + dy * Math.cos(g)) / k + marco.y + marco.alto / 2 }
}

function contorno(ctx, forma) {
  const c = LADO / 2, r = UTIL / 2
  ctx.beginPath()
  if (forma === 'circulo') ctx.arc(c, c, r, 0, 7)
  else if (forma === 'corazon') {
    ctx.moveTo(c, c + r * 0.94)
    ctx.bezierCurveTo(c - r * 1.55, c - r * 0.05, c - r * 0.92, c - r * 1.22, c, c - r * 0.42)
    ctx.bezierCurveTo(c + r * 0.92, c - r * 1.22, c + r * 1.55, c - r * 0.05, c, c + r * 0.94)
  } else if (forma === 'estrella') {
    const P = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.6 : r * 1.06; return [c + k * Math.cos(a), c + r * 0.06 + k * Math.sin(a)] })
    P.forEach(([x, y], i) => { const [ax, ay] = P[(i + 9) % 10], s = i % 2 ? 0.9 : 0.74; ctx[i ? 'lineTo' : 'moveTo'](ax + (x - ax) * s, ay + (y - ay) * s); const [bx, by] = P[(i + 1) % 10]; ctx.quadraticCurveTo(x, y, bx + (x - bx) * s, by + (y - by) * s) })
  } else ctx.roundRect(AIRE, AIRE, UTIL, UTIL, suelta(forma) ? 22 : 64)
  ctx.closePath()
}

/** La foto recortada por la forma, sin borde. e: { fuente, marco, forma, trazo, ajuste } */
function capa(e) {
  const c = lienzo(), ctx = c.getContext('2d', { willReadFrequently: e.efecto !== 'normal' })
  contorno(ctx, e.forma)
  ctx.clip()
  const centrar = (k) => { ctx.scale(k, k); ctx.translate(-(e.marco.x + e.marco.ancho / 2), -(e.marco.y + e.marco.alto / 2)) }
  if (e.forma === 'mano' && e.trazo?.length) {
    // El trazo es una forma más: queda quieto y la foto se mueve adentro
    ctx.save()
    ctx.translate(LADO / 2, LADO / 2)
    centrar(escalaBase(e.marco, e.forma))
    ctx.beginPath()
    e.trazo.forEach((p, i) => { const q = e.trazo[(i + 1) % e.trazo.length]; if (!i) ctx.moveTo((p.x + q.x) / 2, (p.y + q.y) / 2); else ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2) })
    ctx.closePath()
    ctx.restore()
    ctx.clip()
  }
  ctx.translate(LADO / 2 + e.ajuste.x, LADO / 2 + e.ajuste.y)
  ctx.rotate((e.ajuste.giro * Math.PI) / 180)
  centrar(escalaBase(e.marco, e.forma) * e.ajuste.escala)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(e.fuente, 0, 0)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  return c
}

const claridad = (d, i) => (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255
/** Los tonos de cada foto se estiran para que una oscura o lavada también se lea */
function rango(d) {
  const L = []
  for (let i = 0; i < d.length; i += 4 * 97) if (d[i + 3] > 128) L.push(claridad(d, i))
  if (L.length < 8) return [0, 1]
  L.sort((a, b) => a - b)
  const a = L[(L.length * 0.04) | 0], b = L[(L.length * 0.96) | 0]
  return b - a < 0.08 ? [Math.max(0, a - 0.2), Math.min(1, b + 0.2)] : [a, b]
}
const TINTAS = [[42, 10, 84], [255, 92, 138], [255, 244, 214]]
function teñir(c, efecto) {
  if (efecto === 'normal') return c
  const ctx = c.getContext('2d'), img = ctx.getImageData(0, 0, LADO, LADO), d = img.data, [a, b] = rango(d)
  const luz = (i) => Math.min(1, Math.max(0, (claridad(d, i) - a) / (b - a)))
  if (efecto === 'puntos') {
    // Trama de imprenta: puntos en una cuadrícula a 45°, más gordos donde la foto es más oscura
    const paso = 7.5, s = Math.SQRT1_2, n = Math.ceil(LADO / paso)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = '#fbf6e9'
    ctx.fillRect(0, 0, LADO, LADO)
    ctx.fillStyle = '#15121c'
    ctx.beginPath()
    for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) {
      const x = LADO / 2 + (u - v) * paso * s, y = LADO / 2 + (u + v) * paso * s
      if (x < 0 || y < 0 || x >= LADO || y >= LADO) continue
      const i = ((y | 0) * LADO + (x | 0)) * 4
      if (d[i + 3] < 60) continue
      const r = paso * 0.74 * Math.sqrt(1 - luz(i))
      if (r > 0.5) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7) }
    }
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    return c
  }
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const t = luz(i)
    if (efecto === 'gris') d[i] = d[i + 1] = d[i + 2] = t * 255
    else { const [p, q] = t < 0.5 ? [TINTAS[0], TINTAS[1]] : [TINTAS[1], TINTAS[2]], f = t < 0.5 ? t * 2 : t * 2 - 1; for (let k = 0; k < 3; k++) d[i + k] = p[k] + (q[k] - p[k]) * f }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** Dibuja el sticker terminado en `salida` (LADO × LADO) */
export function componer(salida, e) {
  const ctx = salida.getContext('2d'), foto = teñir(capa(e), e.efecto)
  ctx.clearRect(0, 0, LADO, LADO)
  if (e.borde && !(e.forma === 'mano' && !e.trazo?.length)) {
    const s = lienzo(), sc = s.getContext('2d')
    sc.drawImage(foto, 0, 0)
    sc.globalCompositeOperation = 'source-in'
    sc.fillStyle = e.borde
    sc.fillRect(0, 0, LADO, LADO)
    if (e.forma === 'silueta') { // los restos casi transparentes del recorte no dejan borde
      const m = sc.getImageData(0, 0, LADO, LADO)
      for (let i = 3; i < m.data.length; i += 4) m.data[i] = Math.max(0, m.data[i] - 128) * 2
      sc.putImageData(m, 0, 0)
    }
    for (const r of [7, 14]) for (let i = 0; i < 24; i++) ctx.drawImage(s, Math.cos((i * Math.PI) / 12) * r, Math.sin((i * Math.PI) / 12) * r)
  }
  ctx.drawImage(foto, 0, 0)
}

/** El sticker sin márgenes, listo para subir */
export async function exportar(salida) {
  const caja = cajaVisible(salida.getContext('2d').getImageData(0, 0, LADO, LADO).data, LADO, LADO)
  if (!caja || caja.ancho < 48 || caja.alto < 48) throw new Error('El sticker quedó muy chico o vacío. Acercá la foto y probá de nuevo.')
  const c = Object.assign(document.createElement('canvas'), { width: caja.ancho, height: caja.alto })
  c.getContext('2d').drawImage(salida, -caja.x, -caja.y)
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
  if (!blob) throw new Error('No pudimos armar el sticker en este dispositivo.')
  return blob
}

/** La imagen y el rectángulo que importa: toda la foto, o solo lo que quedó al quitar el fondo */
export async function abrirImagen(archivo, soloVisible = false) {
  const img = await createImageBitmap(archivo)
  let marco = { x: 0, y: 0, ancho: img.width, alto: img.height }
  if (soloVisible) {
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), c = Object.assign(document.createElement('canvas'), { width: Math.ceil(img.width * k), height: Math.ceil(img.height * k) }), ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0, c.width, c.height)
    const v = cajaVisible(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, 100)
    if (v) marco = { x: v.x / k, y: v.y / k, ancho: v.ancho / k, alto: v.alto / k }
  }
  return { img, marco }
}
