/** Un solo AudioContext para Estudio. Se crea con el primer toque y se duerme cuando no suena nada. */
let contexto: AudioContext | null = null
let dormir: ReturnType<typeof setTimeout> | undefined
export function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  contexto ??= new AudioContext()
  clearTimeout(dormir)
  if (contexto.state === 'suspended') contexto.resume().catch(() => {})
  return contexto
}
/** Libera la salida de audio un rato después: un contexto despierto gasta batería aunque esté en silencio. */
export function descansarAudio(ms = 1200) {
  clearTimeout(dormir)
  dormir = setTimeout(() => { contexto?.suspend().catch(() => {}) }, ms)
}

const CLAVE = 'lau_estudio_timbre'
export const timbreActivo = () => localStorage.getItem(CLAVE) !== 'no'
export const elegirTimbre = (si: boolean) => localStorage.setItem(CLAVE, si ? 'si' : 'no')
/** Dos campanitas suben al terminar el enfoque y bajan al terminar el descanso */
export function timbre(fase: 'focus' | 'break') {
  const c = audio()
  if (!c) return
  const notas = fase === 'focus' ? [659.3, 880, 1318.5] : [880, 659.3]
  notas.forEach((f, i) => {
    const t = c.currentTime + 0.06 + i * 0.19
    for (const [veces, nivel] of [[1, 0.16], [2.76, 0.045]]) {
      const o = c.createOscillator(), g = c.createGain()
      o.frequency.value = f * veces
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(nivel, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5)
      o.connect(g).connect(c.destination)
      o.start(t)
      o.stop(t + 1.6)
    }
  })
}
