/**
 * Sonidos de ambiente hechos en el dispositivo: no se descarga ni se graba nada. Cada uno se calcula una vez como un tramo
 * que se repite sin costura y después es una sola fuente en bucle, así que suena una hora sin gastar procesador.
 * Le ceden el lugar a la música de LaU y callan en las pausas y los descansos.
 */
import { computed, reactive, watch } from 'vue'
import { reproductor } from '../reproductor'
import { study } from '../useStudy'
import { audio, descansarAudio } from './audio'

export type Sonido = 'lluvia' | 'cafe' | 'marron'
export const SONIDOS: { id: Sonido; texto: string }[] = [{ id: 'lluvia', texto: 'Lluvia' }, { id: 'cafe', texto: 'Cafetería' }, { id: 'marron', texto: 'Ruido marrón' }]
const CLAVE = 'lau_estudio_volumen'
const guardado = Number(localStorage.getItem(CLAVE))
export const ambiente = reactive({ sonido: null as Sonido | null, volumen: guardado > 0 && guardado <= 1 ? guardado : 0.5, preparando: false })

/* ---- Materia prima ---- */
const azar = () => Math.random() * 2 - 1
function marron(n: number) {
  const d = new Float32Array(n)
  let u = 0
  for (let i = 0; i < n; i++) { u = (u + 0.02 * azar()) / 1.02; d[i] = u * 3.4 }
  return d
}
/** Filtro de un polo: suaviza (graves) y lo que sobra son los agudos */
function filtrar(d: Float32Array, hz: number, tasa: number, agudos = false) {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / tasa), r = new Float32Array(d.length)
  let y = 0
  for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); r[i] = agudos ? d[i] - y : y }
  return r
}
const blanco = (n: number) => Float32Array.from({ length: n }, azar)
const golpe = (d: Float32Array, desde: number, tasa: number, hz: number, nivel: number, cae: number) => {
  for (let i = 0, n = Math.floor(cae * 6 * tasa); i < n && desde + i < d.length; i++) d[desde + i] += Math.sin((2 * Math.PI * hz * i) / tasa) * nivel * Math.exp(-i / tasa / cae) * Math.min(1, i / 40)
}
const RECETAS: Record<Sonido, (n: number, tasa: number) => Float32Array> = {
  marron: (n, tasa) => filtrar(marron(n), 420, tasa),
  lluvia(n, tasa) {
    const cortina = filtrar(filtrar(blanco(n), 5200, tasa), 700, tasa, true), fondo = filtrar(marron(n), 180, tasa), d = new Float32Array(n)
    for (let i = 0; i < n; i++) d[i] = cortina[i] * (0.34 + 0.07 * Math.sin((2 * Math.PI * i) / n * 3)) + fondo[i] * 0.42
    for (let g = 0; g < (n / tasa) * 13; g++) golpe(d, Math.floor(Math.random() * n), tasa, 900 + Math.random() * 2600, 0.03 + Math.random() * 0.06, 0.006 + Math.random() * 0.012)
    return d
  },
  cafe(n, tasa) {
    const d = filtrar(marron(n), 260, tasa).map((v) => v * 0.34)
    // Conversaciones de fondo: varias voces sin palabras, cada una con su tono y su ritmo
    for (let v = 0; v < 7; v++) {
      const centro = 260 + v * 130, voz = filtrar(filtrar(blanco(n), centro * 1.9, tasa), centro, tasa, true), ritmo = 2.4 + Math.random() * 2.2, fase = Math.random() * 6, turno = 0.05 + Math.random() * 0.09
      for (let i = 0; i < n; i++) {
        const t = i / tasa, silaba = Math.max(0, Math.sin(2 * Math.PI * ritmo * t + fase + 1.7 * Math.sin(t * 1.3 + v)))
        d[i] += voz[i] * silaba * Math.max(0, Math.sin(2 * Math.PI * turno * t + fase * 2)) * 0.4
      }
    }
    for (let g = 0; g < 9; g++) { const i = Math.floor(Math.random() * n * 0.95), hz = 2300 + Math.random() * 1700; golpe(d, i, tasa, hz, 0.05, 0.05); golpe(d, i + Math.floor(0.07 * tasa), tasa, hz * 1.31, 0.03, 0.04) }
    return d
  },
}
const listos = new Map<Sonido, AudioBuffer>()
async function preparar(c: AudioContext, id: Sonido) {
  const hecho = listos.get(id)
  if (hecho) return hecho
  ambiente.preparando = true
  await new Promise((ok) => setTimeout(ok, 30)) // que se pinte el botón antes de calcular
  const tasa = 24000, dura = id === 'cafe' ? 22 : 14, n = tasa * dura, union = Math.floor(tasa * 1.5), b = c.createBuffer(2, n, tasa)
  for (let canal = 0; canal < 2; canal++) {
    const d = RECETAS[id](n + union, tasa), salida = b.getChannelData(canal)
    // El final se funde con el principio: el bucle no tiene costura
    for (let i = 0; i < n; i++) { const k = i < union ? i / union : 1; salida[i] = d[i] * Math.sqrt(k) + (i < union ? d[n + i] * Math.sqrt(1 - k) : 0) }
  }
  listos.set(id, b)
  ambiente.preparando = false
  return b
}

/* ---- Que suene ---- */
let fuente: AudioBufferSourceNode | null = null, salida: GainNode | null = null, puesto: Sonido | null = null, turno = 0
/** La música de LaU, una pausa o un descanso lo callan sin apagarlo: vuelve solo */
export const enEspera = computed(() => reproductor.sonando || study.timer.status === 'paused' || (study.timer.phase !== 'focus' && study.timer.status === 'running'))
export const audible = computed(() => (enEspera.value ? null : ambiente.sonido))
function callar(suave = 0.5) {
  const f = fuente, g = salida
  fuente = salida = null
  puesto = null
  if (!f || !g) return
  const c = g.context
  g.gain.cancelScheduledValues(c.currentTime)
  g.gain.setTargetAtTime(0, c.currentTime, suave / 3)
  setTimeout(() => { f.stop(); f.disconnect(); g.disconnect(); if (!fuente) descansarAudio(300) }, suave * 1000 + 250)
}
async function sonar(id: Sonido | null) {
  const mio = ++turno
  if (id === puesto) return
  if (!id) return callar()
  const c = audio()
  if (!c) return
  const b = await preparar(c, id)
  if (mio !== turno) return
  callar(0.4)
  audio()
  fuente = c.createBufferSource()
  salida = c.createGain()
  fuente.buffer = b
  fuente.loop = true
  salida.gain.value = 0
  salida.gain.setTargetAtTime(nivel(), c.currentTime + 0.05, 0.45)
  fuente.connect(salida).connect(c.destination)
  fuente.start()
  puesto = id
}
const nivel = () => ambiente.volumen ** 1.6 * 0.9
watch(audible, (id) => void sonar(id))
watch(() => ambiente.volumen, (v) => {
  localStorage.setItem(CLAVE, String(v))
  if (salida) salida.gain.setTargetAtTime(nivel(), salida.context.currentTime, 0.06)
})
export const alternarSonido = (id: Sonido) => { ambiente.sonido = ambiente.sonido === id ? null : id }
/** Sin sesión, el sonido no sigue fuera de Enfoque: ahí no hay cómo apagarlo */
export const apagarSiNoHaySesion = () => { if (!study.focusActive.value) ambiente.sonido = null }
// Al terminar por hoy también calla; entre un descanso y el bloque que sigue hay un instante en reposo que no cuenta
let fin: ReturnType<typeof setTimeout> | undefined
watch(() => study.timer.status, (s, antes) => { clearTimeout(fin); if (s === 'idle' && antes !== 'idle') fin = setTimeout(apagarSiNoHaySesion, 5000) })
// Al cambiar de cuenta no queda nada sonando
watch(study.accountId, () => (ambiente.sonido = null))
