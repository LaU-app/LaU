/**
 * Color de acento de una carátula: el tono más vivo de la imagen, con luminosidad controlada para que siempre
 * se distinga del fondo. Si la imagen no se puede leer (CORS, sin conexión), queda el morado de LaU.
 */
export const COLOR_BASE = { fondo: '#8a2be2', rgb: '138, 43, 226', sobre: '#ffffff' }
const guardados = new Map()

const aHsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
const aRgb = (h, s, l) => [0, 8, 4].map((n) => {
  const k = (n + h / 30) % 12
  return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
})
const luminancia = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0)

/** Elige el acento entre los píxeles RGBA. Agrupa por tono y premia saturación y presencia. */
export function acentoDe(pixeles) {
  const grupos = new Map()
  for (let i = 0; i < pixeles.length; i += 4) {
    if (pixeles[i + 3] < 200) continue
    const [h, s, l] = aHsl(pixeles[i], pixeles[i + 1], pixeles[i + 2])
    if (s < 0.22 || l < 0.12 || l > 0.92) continue
    const k = Math.floor(h / 24)
    const g = grupos.get(k) ?? { peso: 0, h: 0, s: 0, l: 0 }
    const p = s * (1 - Math.abs(l - 0.5))
    grupos.set(k, { peso: g.peso + p, h: g.h + h * p, s: g.s + s * p, l: g.l + l * p })
  }
  const mejor = [...grupos.values()].sort((a, b) => b.peso - a.peso)[0]
  if (!mejor || mejor.peso < pixeles.length / 4 * 0.012) return COLOR_BASE
  const rgb = aRgb(mejor.h / mejor.peso, Math.min(0.92, Math.max(0.5, mejor.s / mejor.peso)), Math.min(0.56, Math.max(0.42, mejor.l / mejor.peso)))
  return { fondo: `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`, rgb: rgb.join(', '), sobre: 1.05 / (luminancia(rgb) + 0.05) >= 3 ? '#ffffff' : '#1b1626' }
}

export function colorDe(url) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(COLOR_BASE)
  if (!guardados.has(url)) {
    guardados.set(url, new Promise((listo) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onerror = () => listo(COLOR_BASE)
      img.onload = () => {
        try {
          const c = Object.assign(document.createElement('canvas'), { width: 24, height: 24 })
          const ctx = c.getContext('2d', { willReadFrequently: true })
          ctx.drawImage(img, 0, 0, 24, 24)
          listo(acentoDe(ctx.getImageData(0, 0, 24, 24).data))
        } catch {
          listo(COLOR_BASE)
        }
      }
      img.src = url.replace(/\/\d+x\d+bb/, '/100x100bb') // iTunes: la carátula chica alcanza
    }))
  }
  return guardados.get(url)
}
