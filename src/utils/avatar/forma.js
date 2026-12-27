/** Contornos a mano para los avatares: [x, y] curva suave, [x, y, 1] punta. */
const n = (v) => +v.toFixed(1)
export function forma(P, { cerrada = true, tension = 1 } = {}) {
  const N = P.length
  const en = (i) => (cerrada ? P[(i + N) % N] : P[Math.max(0, Math.min(N - 1, i))])
  const tangente = (i) => {
    const a = en(i - 1), b = en(i + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    return [dx / l, dy / l]
  }
  let d = `M${n(P[0][0])} ${n(P[0][1])}`
  for (let i = 0; i < (cerrada ? N : N - 1); i++) {
    const a = en(i), b = en(i + 1), largo = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.36 * tension
    const recta = [(b[0] - a[0]) / 3, (b[1] - a[1]) / 3], ta = tangente(i), tb = tangente(i + 1)
    const c1 = a[2] ? [a[0] + recta[0], a[1] + recta[1]] : [a[0] + ta[0] * largo, a[1] + ta[1] * largo]
    const c2 = b[2] ? [b[0] - recta[0], b[1] - recta[1]] : [b[0] - tb[0] * largo, b[1] - tb[1] * largo]
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(b[0])} ${n(b[1])}`
  }
  return d + (cerrada ? 'Z' : '')
}

const canal = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mezclar = (a, b, t) => { const A = canal(a), B = canal(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}` }
export const luz = (hex) => { const [r, g, b] = canal(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 }

export const esCalido = (hex) => { const [r, g, b] = canal(hex); return r > g && g > b && luz(hex) < 0.62 }
/** ¿Se lee mejor con tinta que con blanco? Contraste WCAG */
export const pideTinta = (hex) => { const [r, g, b] = canal(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 }

export const estrella = (x, y, r, puntas = 7, giro = 0, dentro = 0.44) => `M${Array.from({ length: puntas * 2 }, (_, i) => { const a = (i * Math.PI) / puntas - Math.PI / 2 + (giro * Math.PI) / 180, k = i % 2 ? r * dentro : r; return `${n(x + k * Math.cos(a))} ${n(y + k * Math.sin(a))}` }).join('L')}Z`
export const corazon = (x, y, r) => `M${n(x)} ${n(y + r * 0.9)}C${n(x - r * 1.5)} ${n(y - r * 0.1)} ${n(x - r * 0.8)} ${n(y - r * 1.2)} ${n(x)} ${n(y - r * 0.35)}C${n(x + r * 0.8)} ${n(y - r * 1.2)} ${n(x + r * 1.5)} ${n(y - r * 0.1)} ${n(x)} ${n(y + r * 0.9)}Z`
/** Mechón rizado: una onda que sigue un recorrido de puntos, con vueltas parejas */
export function rizo(P, amplitud, paso) {
  const tramos = P.slice(1).map((b, i) => ({ a: P[i], b, l: Math.hypot(b[0] - P[i][0], b[1] - P[i][1]) }))
  const total = tramos.reduce((s, t) => s + t.l, 0), n = Math.max(4, Math.round(total / paso)) * 2, salida = []
  for (let i = 0; i <= n; i++) {
    let d = (total * i) / n, t = tramos[0]
    for (t of tramos) { if (d <= t.l) break; d -= t.l }
    const k = Math.min(1, d / t.l), ux = (t.b[0] - t.a[0]) / t.l, uy = (t.b[1] - t.a[1]) / t.l, s = (i % 2 ? 1 : -1) * amplitud * (i === 0 || i === n ? 0.2 : 1)
    salida.push([t.a[0] + (t.b[0] - t.a[0]) * k - uy * s, t.a[1] + (t.b[1] - t.a[1]) * k + ux * s])
  }
  return forma(salida, { cerrada: false, tension: 1.18 })
}
