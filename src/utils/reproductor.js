/**
 * Un solo <audio> para toda la app. Tarjetas y píldora leen este mismo estado: al sonar otra canción la anterior
 * se detiene, navegar no duplica ni corta el audio y nada empieza a sonar solo.
 */
import { reactive } from 'vue'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { COLOR_BASE, colorDe } from './colorPortada'
import { dejarDeEscuchar, escuchar, puedeEscuchar } from './ritmo'

const VACIO = { post: null, sonando: false, cargando: false, progreso: 0, tiempo: 0, duracion: 0, error: false }
export const reproductor = reactive({ ...VACIO, tarjetaVisible: false, color: COLOR_BASE })
let audio = null

function preparar() {
  if (audio) return audio
  audio = new Audio()
  audio.preload = 'none'
  audio.addEventListener('play', () => (reproductor.sonando = true))
  audio.addEventListener('playing', () => { reproductor.cargando = false; escuchar(audio) })
  audio.addEventListener('waiting', () => (reproductor.cargando = true))
  audio.addEventListener('pause', () => { Object.assign(reproductor, { sonando: false, cargando: false }); dejarDeEscuchar() })
  audio.addEventListener('ended', () => Object.assign(reproductor, { sonando: false, progreso: 0, tiempo: 0 }))
  audio.addEventListener('durationchange', () => (reproductor.duracion = Number.isFinite(audio.duration) ? audio.duration : 0))
  audio.addEventListener('timeupdate', () => Object.assign(reproductor, { tiempo: audio.currentTime, progreso: audio.duration ? audio.currentTime / audio.duration : 0 }))
  audio.addEventListener('error', () => reproductor.post && !sinPermiso() && fallar())
  if (Capacitor.isNativePlatform()) App.addListener('appStateChange', ({ isActive }) => !isActive && audio.pause())
  return audio
}

const fallar = () => Object.assign(reproductor, { sonando: false, cargando: false, error: true })
/** Avance exacto, para dibujar cuadro por cuadro (timeupdate solo avisa unas cuatro veces por segundo) */
export const avanceReal = () => (audio?.duration ? audio.currentTime / audio.duration : 0)

/* Las olas leen el audio, y para eso hay que pedirlo con permiso (CORS). Si el servidor no lo da, se vuelve a pedir sin
   él: la canción suena igual y las olas se mueven solas. */
let intento = 0
function sinPermiso() {
  if (audio.crossOrigin === null) return false
  audio.crossOrigin = null
  audio.src = reproductor.post.itunes_preview_url
  sonar()
  return true
}
function sonar() {
  const este = ++intento
  reproductor.cargando = true
  audio.play().catch((e) => {
    if (este !== intento || !reproductor.post || e.name === 'AbortError') return
    if (e.name === 'NotAllowedError' || !sinPermiso()) fallar()
  })
}

export function alternarMusica(post) {
  if (!post?.itunes_preview_url) return
  const a = preparar()
  if (reproductor.post?.id !== post.id || reproductor.error) {
    Object.assign(reproductor, VACIO, { post, color: COLOR_BASE, tarjetaVisible: visibles.has(post.id) })
    a.crossOrigin = puedeEscuchar() ? 'anonymous' : null
    a.src = post.itunes_preview_url
    colorDe(post.itunes_artwork_url).then((c) => reproductor.post?.id === post.id && (reproductor.color = c))
  }
  if (a.paused) sonar()
  else a.pause()
}

export function cerrarMusica() {
  audio?.pause()
  Object.assign(reproductor, VACIO)
}

/*
 * Tarjetas a la vista. La misma canción puede estar en el feed y en el hilo abierto a la vez: la píldora
 * aparece solo cuando no queda ninguna. Se guarda dónde estaba la carátula para que viaje hasta la píldora.
 */
const visibles = new Map()
export function anotarTarjeta(id, el, visible) {
  const grupo = visibles.get(id) ?? new Set()
  visible ? grupo.add(el) : grupo.delete(el)
  grupo.size ? visibles.set(id, grupo) : visibles.delete(id)
  if (reproductor.post?.id === id) reproductor.tarjetaVisible = visibles.has(id)
}
export const caratulaVisible = () => [...(visibles.get(reproductor.post?.id) ?? [])].at(-1)?.querySelector('[data-caratula]') ?? null

export const minutos = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`

window.addEventListener('lau-cuenta', cerrarMusica)
