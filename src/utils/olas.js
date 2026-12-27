/**
 * Las olas de la música: el agua llena la tarjeta a medida que avanza la canción. Son tres láminas del mismo color que
 * se cruzan; juntas tiñen el fondo un 30 %, lo justo para que el texto se siga leyendo encima.
 */
const LAMINAS = [
  { tinta: 0.12, delante: 15, alto: 7, crece: 13, largo: 128, veloz: -0.23, banda: 'medios' },
  { tinta: 0.1, delante: 7, alto: 6, crece: 10, largo: 82, veloz: 0.38, banda: 'agudos' },
  { tinta: 0.12, delante: 0, alto: 6, crece: 12, largo: 100, veloz: -0.45, banda: 'graves' },
]
const VUELTA = Math.PI * 2
const MAX_GOTAS = 14
/** Nivel con el agua entera fuera de la vista: donde arranca y adonde vuelve al terminar */
export const VACIA = -0.12

export const crearOla = (nivel = 0, sonando = false) => ({ nivel, prisa: 0, calma: sonando ? 0 : 1, empuje: 0, impulso: 0, fases: [0.4, 2.1, 4], altos: LAMINAS.map((l) => l.alto), gotas: [] })

/** Avanza dt segundos. Devuelve true mientras algo siga moviéndose */
export function avanzar(ola, dt, { nivel, sonando, fuerza, ancho, alto }) {
  // El nivel llega con un resorte apenas flojo: al empezar entra de golpe y al terminar se vacía
  ola.prisa += ((nivel - ola.nivel) * 95 - ola.prisa * 16) * dt
  ola.nivel += ola.prisa * dt
  ola.calma += ((sonando ? 0 : 1) - ola.calma) * Math.min(1, dt * (sonando ? 6 : 2.6))
  const vivo = 1 - ola.calma
  if (sonando && fuerza.golpe) { ola.impulso += fuerza.golpe * 95; salpicar(ola, fuerza.golpe, ancho, alto) }
  ola.impulso += (-ola.empuje * 210 - ola.impulso * 13) * dt
  ola.empuje += ola.impulso * dt
  LAMINAS.forEach((l, i) => {
    ola.fases[i] += l.veloz * VUELTA * dt * (0.12 + vivo * (0.75 + fuerza.medios * 0.7))
    const meta = l.alto * (0.35 + 0.65 * vivo) + l.crece * fuerza[l.banda] * vivo
    ola.altos[i] += (meta - ola.altos[i]) * Math.min(1, dt * 14)
  })
  ola.gotas = ola.gotas.filter((g) => { g.vy += 300 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vida -= dt; return g.vida > 0 && g.y < alto + 6 })
  return sonando || ola.calma < 0.985 || ola.gotas.length > 0 || Math.abs(ola.prisa) > 0.002 || Math.abs(nivel - ola.nivel) > 0.001 || Math.abs(ola.impulso) > 0.5
}
function salpicar(ola, golpe, ancho, alto) {
  for (let i = 0; i < 2 + Math.round(golpe * 2) && ola.gotas.length < MAX_GOTAS; i++) {
    const y = alto * (0.12 + Math.random() * 0.6)
    ola.gotas.push({ x: borde(ola, 2, y, ancho) - 2, y, vx: 34 + Math.random() * 70 * golpe, vy: -40 - Math.random() * 60, r: 1.3 + Math.random() * 2, vida: 0.5 + Math.random() * 0.35 })
  }
}
/** Hasta dónde llega una lámina a esa altura */
export function borde(ola, i, y, ancho) {
  const l = LAMINAS[i], f = ola.fases[i], a = (y / l.largo) * VUELTA
  const curva = Math.sin(a + f) * 0.68 + Math.sin(a * 1.9 - f * 0.7 + i) * 0.32 // dos ondas que no coinciden: nunca se repite igual
  return ola.nivel * ancho + l.delante * (1 - ola.calma * 0.45) + ola.empuje * (1 - i * 0.12) + curva * ola.altos[i]
}

/**
 * Dibuja un cuadro completo. No da nada por hecho del lienzo: el navegador puede reiniciarlo en cualquier momento (cambio
 * de GPU, pestaña dormida) y volver a escala 1; borrar solo «ancho × alto» dejaría restos de los cuadros anteriores.
 */
export function pintar(ctx, ola, ancho, alto, rgb) {
  const { width, height } = ctx.canvas
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width, height)
  if (ola.nivel <= VACIA + 0.005) return
  ctx.setTransform(width / ancho, 0, 0, height / alto, 0, 0)
  const trazar = (i) => { for (let y = -4; y <= alto + 4; y += 4) ctx.lineTo(borde(ola, i, y, ancho), y) }
  LAMINAS.forEach((l, i) => {
    ctx.fillStyle = `rgba(${rgb}, ${l.tinta})`
    ctx.beginPath()
    ctx.moveTo(-2, -4)
    trazar(i)
    ctx.lineTo(-2, alto + 4)
    ctx.fill()
  })
  // La cresta: más marcada cuando la música empuja, sin llegar a tapar la letra que cruza
  ctx.strokeStyle = `rgba(${rgb}, ${(0.18 + Math.min(0.18, ola.altos[2] / 90) * (1 - ola.calma)).toFixed(3)})`
  ctx.lineWidth = 1.75
  ctx.lineJoin = 'round'
  ctx.beginPath()
  trazar(2)
  ctx.stroke()
  for (const g of ola.gotas) {
    ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.42, g.vida * 1.3).toFixed(3)})`
    ctx.beginPath()
    ctx.arc(g.x, g.y, g.r, 0, VUELTA)
    ctx.fill()
  }
}
