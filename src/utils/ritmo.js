/**
 * Cuánta fuerza tiene la canción en este instante, para que las olas se muevan con ella.
 *
 * Se escucha una copia (captureStream): el sonido sigue su camino de siempre y, si algo de esto falla, la música no se
 * entera. Donde no existe (iPhone) o el servidor no deja leer el audio, queda un vaivén propio.
 */
const Contexto = typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext
export const puedeEscuchar = () => Boolean(Contexto && typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype.captureStream)

let ctx = null, analizador = null, fuente = null, pista = null, origen = '', datos = null
const callar = () => { fuente?.disconnect(); pista?.stop(); fuente = pista = null; origen = '' }

export function escuchar(audio) {
  if (!puedeEscuchar() || audio.crossOrigin === null) return callar()
  try {
    ctx ??= new Contexto()
    ctx.resume()
    if (fuente && origen === audio.currentSrc && pista?.readyState === 'live') return
    callar()
    const copia = audio.captureStream()
    pista = copia.getAudioTracks()[0]
    if (!pista) return
    if (!analizador) {
      analizador = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: 0.5, minDecibels: -82, maxDecibels: -10 })
      datos = new Uint8Array(analizador.frequencyBinCount)
    }
    fuente = ctx.createMediaStreamSource(copia)
    fuente.connect(analizador)
    origen = audio.currentSrc
  } catch {
    callar()
  }
}
export const dejarDeEscuchar = () => ctx?.suspend().catch(() => {})

/** Promedio (0 a 1) de las frecuencias entre dos valores en Hz */
export function banda(espectro, frecuencia, desde, hasta) {
  const paso = frecuencia / 2 / espectro.length, a = Math.max(1, Math.round(desde / paso)), b = Math.min(espectro.length, Math.max(a + 1, Math.round(hasta / paso)))
  let suma = 0
  for (let i = a; i < b; i++) suma += espectro[i]
  return suma / (b - a) / 255
}

/**
 * Convierte el volumen de cada banda en movimiento: lo compara con lo que esa misma canción venía haciendo, así una
 * balada también mece el agua y una canción fuerte no la deja pegada arriba. `golpe` es el salto de los graves.
 */
export function crearOido() {
  const piso = { graves: 0.2, medios: 0.2, agudos: 0.1 }, techo = { graves: 0.45, medios: 0.4, agudos: 0.3 }, sale = { graves: 0, medios: 0, agudos: 0, golpe: 0 }
  let previo = 0, descanso = 0
  return (crudo, dt) => {
    for (const k of ['graves', 'medios', 'agudos']) {
      const v = crudo[k]
      piso[k] += (v - piso[k]) * Math.min(1, dt * (v < piso[k] ? 6 : 0.25))
      techo[k] += (v - techo[k]) * Math.min(1, dt * (v > techo[k] ? 12 : 0.35))
      const t = Math.min(1, Math.max(0, (v - piso[k]) / Math.max(0.12, techo[k] - piso[k])))
      sale[k] += (t - sale[k]) * Math.min(1, dt * (t > sale[k] ? 22 : 6)) // sube de golpe y baja como agua
    }
    descanso -= dt
    const salto = crudo.graves - previo
    previo += salto * Math.min(1, dt * 14)
    sale.golpe = salto > 0.07 && sale.graves > 0.45 && descanso <= 0 ? Math.min(1, 0.45 + salto * 3) : 0
    if (sale.golpe) descanso = 0.22
    return sale
  }
}

/** Sin audio que leer: un vaivén tranquilo, con un empujón cada tanto */
export const vaiven = (t) => ({ graves: 0.3 + 0.32 * Math.max(0, Math.sin(t * 5.2)) ** 4, medios: 0.32 + 0.12 * Math.sin(t * 1.7) + 0.08 * Math.sin(t * 2.9), agudos: 0.2 })

export function crudo(t) {
  if (!fuente || pista?.readyState !== 'live' || ctx.state !== 'running') return vaiven(t)
  analizador.getByteFrequencyData(datos)
  return { graves: banda(datos, ctx.sampleRate, 40, 160), medios: banda(datos, ctx.sampleRate, 300, 2200), agudos: banda(datos, ctx.sampleRate, 3500, 9000) }
}
