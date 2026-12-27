/**
 * Chat: una bandeja y un canal privado para toda la app; cada conversación escucha lo suyo.
 *
 * Un mensaje puede llegar tres veces (optimista, respuesta HTTP y evento privado). Las tres comparten
 * el id que genera la app, así que siempre se reconcilian en una sola fila.
 */
import { computed, reactive } from 'vue'
import chatService from '@/services/chatService'
import { api } from '@/services/api'
import { comoError } from '@/services/foroService'
import { alCambiarConexion, getEcho } from '@/services/tiempoReal'
import { ponerMensajes } from './useContadores'
import { useSesion } from './useSesion'
import { uuid7 } from './uuid'

const PAGINA = 30
const sesion = useSesion()
const bandeja = reactive({ contactos: [], favoritos: [], estado: 'inicial', error: null, conexion: 'connecting', scroll: 0 })
const conversaciones = new Set()

/** Une mensajes por id. Lo que confirmó el servidor manda; lo pendiente se queda al final. */
export function unirMensajes(actuales, llegan) {
  const porId = new Map(actuales.map((m) => [m.id, m]))
  for (const m of llegan) porId.set(m.id, { ...porId.get(m.id), ...m, estado: m.estado })
  return [...porId.values()].sort((a, b) => {
    if (Boolean(a.estado) !== Boolean(b.estado)) return a.estado ? 1 : -1
    const ta = Date.parse(a.created_at) / 1000 | 0
    const tb = Date.parse(b.created_at) / 1000 | 0
    return ta - tb || (a.id < b.id ? -1 : 1)
  })
}

/* ---- Bandeja ---- */
export async function cargarBandeja() {
  if (bandeja.estado === 'inicial') bandeja.estado = 'cargando'
  try {
    const [c, f] = await Promise.all([chatService.getContacts(), chatService.getFavorites().catch(() => ({ data: [] }))])
    Object.assign(bandeja, { contactos: c.data, favoritos: f.data.map((x) => x.id), estado: 'listo', error: null })
    ponerMensajes(c.data.reduce((n, x) => n + x.unread_count, 0))
  } catch (e) {
    bandeja.error = comoError(e, 'No pudimos cargar tus mensajes.')
    bandeja.estado = bandeja.contactos.length ? 'listo' : 'error'
  }
}
const ordenar = () => (bandeja.contactos = [...bandeja.contactos].sort((a, b) => Date.parse(b.last_message_date) - Date.parse(a.last_message_date)))
const contarNuevos = () => ponerMensajes(bandeja.contactos.reduce((n, x) => n + x.unread_count, 0))

function anotar(mensaje, otraId, { nuevo = false } = {}) {
  const contacto = bandeja.contactos.find((c) => c.id === otraId)
  if (!contacto) return cargarBandeja()
  Object.assign(contacto, { last_message: mensaje.body || '📎 Archivo', last_message_date: mensaje.created_at, last_message_mine: !nuevo && Number(mensaje.from_id) === sesion.user?.id, last_message_seen: false, unread_count: contacto.unread_count + (nuevo ? 1 : 0) })
  ordenar()
  contarNuevos()
}
function marcarLeida(otraId) {
  const contacto = bandeja.contactos.find((c) => c.id === otraId)
  if (contacto) contacto.unread_count = 0
  contarNuevos()
}

/* ---- Canal privado: uno por cuenta ---- */
let canal = null
let soltarConexion = null

function recibir(m) {
  const otra = Number(m.from_id)
  const abierta = [...conversaciones].find((c) => c.id === otra && c.visible())
  conversaciones.forEach((c) => c.id === otra && c.llega(m))
  anotar(m, otra, { nuevo: !abierta })
}

export function conectarChat() {
  const id = sesion.user?.id
  if (!id || canal === `chatify.${id}`) return
  desconectarChat()
  canal = `chatify.${id}`
  getEcho().private(canal)
    .listen('.messaging', recibir)
    .listen('.client-typing', (e) => conversaciones.forEach((c) => c.id === Number(e.from_id) && c.escribe()))
    .listen('.client-seen', (e) => {
      conversaciones.forEach((c) => c.id === Number(e.from_id) && c.vieron())
      const contacto = bandeja.contactos.find((c) => c.id === Number(e.from_id))
      if (contacto) contacto.last_message_seen = true
    })
  let antes = null
  soltarConexion = alCambiarConexion((estado) => {
    bandeja.conexion = estado
    // Lo que llegó durante el corte no se repite por el canal: se pide al servidor
    if (estado === 'connected' && antes && antes !== 'connected' && antes !== 'inicial') {
      cargarBandeja()
      conversaciones.forEach((c) => c.sincronizar())
    }
    if (estado !== 'connecting' || antes) antes = estado === 'connected' && !antes ? 'connected' : estado
  })
}
export function desconectarChat() {
  if (canal) getEcho().leave(canal)
  soltarConexion?.()
  canal = soltarConexion = null
}
window.addEventListener('lau-cuenta', () => {
  conversaciones.forEach((c) => c.cerrar())
  if (canal && sesion.user) desconectarChat()
  canal = soltarConexion = null
  Object.assign(bandeja, { contactos: [], favoritos: [], estado: 'inicial', error: null, scroll: 0 })
  if (sesion.user) conectarChat()
})

export const useBandeja = () => ({ bandeja, cargarBandeja, sinConexion: computed(() => ['unavailable', 'disconnected', 'failed'].includes(bandeja.conexion)) })

/* ---- Una conversación ---- */
export function crearConversacion(id, { alLlegar = () => {} } = {}) {
  const c = reactive({ id, persona: null, mensajes: [], hayMas: false, estado: 'cargando', cargandoAntes: false, error: null, escribiendo: false, favorita: false })
  const pendientes = new Map() // id -> archivo, para reintentar
  let enPantalla = false
  let relojEscribe = null
  let ultimoAviso = 0
  const yo = () => sesion.user?.id

  async function identificar() {
    const conocida = bandeja.contactos.find((x) => x.id === id)
    if (conocida) c.persona = conocida
    else {
      const { data } = await api.get(`/perfil/${id}`)
      c.persona = data.data
    }
  }

  async function cargar() {
    c.estado = 'cargando'
    c.error = null
    try {
      const [pagina] = await Promise.all([chatService.getPage(id, { limit: PAGINA }), identificar()])
      Object.assign(c, { mensajes: unirMensajes(c.mensajes.filter((m) => m.estado), pagina.data), hayMas: pagina.has_more, estado: 'listo' })
      leer()
      chatService.checkFavorite(id).then((r) => (c.favorita = r.data.is_favorite)).catch(() => {})
    } catch (e) {
      Object.assign(c, { error: comoError(e, 'No pudimos abrir esta conversación.'), estado: 'error' })
    }
  }

  async function anteriores() {
    if (!c.hayMas || c.cargandoAntes) return
    const primero = c.mensajes.find((m) => !m.estado)
    c.cargandoAntes = true
    try {
      const pagina = await chatService.getPage(id, { limit: PAGINA, before: primero.id })
      c.mensajes = unirMensajes(c.mensajes, pagina.data)
      c.hayMas = pagina.has_more
    } finally {
      c.cargandoAntes = false
    }
  }

  /** Tras un corte: trae lo último. Si el hueco es mayor a una página, se recarga desde lo más nuevo. */
  async function sincronizar() {
    if (c.estado !== 'listo') return
    try {
      const pagina = await chatService.getPage(id, { limit: PAGINA })
      const conocidos = new Set(c.mensajes.map((m) => m.id))
      const enlaza = !pagina.data.length || pagina.data.some((m) => conocidos.has(m.id))
      const nuevos = pagina.data.filter((m) => !conocidos.has(m.id) && Number(m.from_id) === id).length
      c.mensajes = unirMensajes(enlaza ? c.mensajes : c.mensajes.filter((m) => m.estado), pagina.data)
      if (!enlaza) c.hayMas = pagina.has_more
      if (nuevos) { alLlegar(); leer() }
    } catch { /* se intenta en la próxima reconexión */ }
  }

  async function mandar(m) {
    try {
      const guardado = await chatService.sendMessage(id, m.body, pendientes.get(m.id), m.id)
      c.mensajes = unirMensajes(c.mensajes, [{ ...guardado, estado: undefined, error: undefined }])
      pendientes.delete(m.id)
      anotar(guardado, id)
      return true
    } catch (e) {
      c.mensajes = c.mensajes.map((x) => (x.id === m.id && x.estado ? { ...x, estado: 'error', error: comoError(e, 'No se envió.').message } : x))
      return false
    }
  }
  function enviar(texto, archivo = null) {
    const m = { id: uuid7(), body: texto || null, from_id: yo(), to_id: id, seen: 0, created_at: new Date().toISOString(), estado: 'enviando', local: archivo ? { nombre: archivo.name, tipo: archivo.type, url: URL.createObjectURL(archivo) } : null }
    pendientes.set(m.id, archivo)
    c.mensajes = unirMensajes(c.mensajes, [m])
    return mandar(m)
  }
  function reintentar(m) {
    c.mensajes = c.mensajes.map((x) => (x.id === m.id ? { ...x, estado: 'enviando' } : x))
    return mandar(m)
  }
  const descartar = (m) => {
    pendientes.delete(m.id)
    c.mensajes = c.mensajes.filter((x) => x.id !== m.id)
  }

  function leer() {
    if (!enPantalla || document.hidden) return
    if (!c.mensajes.some((m) => Number(m.from_id) === id && !Number(m.seen))) return
    c.mensajes = c.mensajes.map((m) => (Number(m.from_id) === id ? { ...m, seen: 1 } : m))
    marcarLeida(id)
    chatService.makeSeen(id).catch(() => {})
  }
  function avisarEscritura() {
    if (Date.now() - ultimoAviso < 2000) return
    ultimoAviso = Date.now()
    chatService.typing(id).catch(() => {})
  }
  async function alternarFavorita() {
    const { data } = await chatService.toggleFavorite(id)
    c.favorita = data.status === 'added'
    bandeja.favoritos = c.favorita ? [...bandeja.favoritos, id] : bandeja.favoritos.filter((x) => x !== id)
  }

  const enlace = {
    id,
    visible: () => enPantalla && !document.hidden,
    llega(m) {
      c.escribiendo = false
      c.mensajes = unirMensajes(c.mensajes, [m])
      alLlegar(m)
      leer()
    },
    escribe() {
      c.escribiendo = true
      clearTimeout(relojEscribe)
      relojEscribe = setTimeout(() => (c.escribiendo = false), 3000)
    },
    vieron: () => (c.mensajes = c.mensajes.map((m) => (Number(m.from_id) === yo() && !m.estado ? { ...m, seen: 1 } : m))),
    sincronizar,
    cerrar,
  }
  const alVolver = () => !document.hidden && leer()
  function entrar() {
    enPantalla = true
    conversaciones.add(enlace)
    document.addEventListener('visibilitychange', alVolver)
    leer()
  }
  function salir() {
    enPantalla = false
    conversaciones.delete(enlace)
    document.removeEventListener('visibilitychange', alVolver)
    clearTimeout(relojEscribe)
    c.escribiendo = false
  }
  function cerrar() {
    salir()
    c.mensajes.forEach((m) => m.local?.url && URL.revokeObjectURL(m.local.url))
    Object.assign(c, { mensajes: [], persona: null, estado: 'cerrada' })
  }
  return { c, cargar, anteriores, sincronizar, enviar, reintentar, descartar, avisarEscritura, alternarFavorita, entrar, salir, cerrar }
}
