/**
 * Estado del foro, compartido entre tamaños y conservado al volver de un hilo.
 * Cada vista (Para vos, Recientes o un filtro) guarda su lista y su cursor.
 */
import { computed, reactive } from 'vue'
import foro from '@/services/foroService'
import { alCambiarContenido } from './useUtilidad'

const nueva = () => ({ hilos: [], siguiente: null, marca: null, meta: null, estado: 'inicial', error: null, cargandoMas: false, nuevos: 0 })
const estado = reactive({ vista: 'para_vos', filtro: null, materia: null, listas: {}, contexto: null })
let peticion = 0

const clave = () => (estado.filtro || estado.materia ? `filtro:${estado.filtro || ''}:${estado.materia || ''}` : estado.vista)
// Se lee de nuevo después de crearla: la asignación devuelve el objeto original, sin reactividad
const lista = computed(() => {
  const k = clave()
  if (!estado.listas[k]) estado.listas[k] = nueva()
  return estado.listas[k]
})
const parametros = () => ({ orden: estado.filtro || estado.materia ? 'recientes' : estado.vista, filtro: estado.filtro, materia: estado.materia })

/** Une páginas sin repetir hilos aunque el servidor devuelva alguno dos veces. */
export function unir(actuales, llegan) {
  const vistos = new Set(actuales.map((p) => p.id))
  return [...actuales, ...llegan.filter((p) => !vistos.has(p.id) && vistos.add(p.id))]
}

async function cargar({ silencioso = false } = {}) {
  const destino = lista.value
  const turno = ++peticion
  if (!silencioso || destino.estado === 'inicial') destino.estado = destino.hilos.length ? 'refrescando' : 'cargando'
  destino.error = null
  try {
    const { data, meta } = await foro.feed(parametros())
    if (turno !== peticion && destino !== lista.value) return
    Object.assign(destino, { hilos: data, siguiente: meta.siguiente, marca: meta.marca, meta, estado: 'listo', nuevos: 0 })
  } catch (error) {
    destino.error = error
    destino.estado = destino.hilos.length ? 'listo' : 'error'
  }
}

async function cargarMas() {
  const destino = lista.value
  if (!destino.siguiente || destino.cargandoMas) return
  destino.cargandoMas = true
  destino.error = null
  try {
    const { data, meta } = await foro.feed({ ...parametros(), cursor: destino.siguiente })
    destino.hilos = unir(destino.hilos, data)
    destino.siguiente = meta.siguiente
    destino.meta = { ...destino.meta, vencido: meta.vencido }
  } catch (error) {
    destino.error = error
  } finally {
    destino.cargandoMas = false
  }
}

/** Solo cuenta: los hilos nuevos entran cuando la persona lo pide, para no moverle la lectura. */
async function revisarNovedades() {
  const destino = lista.value
  if (!destino.marca || document.hidden || destino.estado !== 'listo') return
  try {
    destino.nuevos = await foro.novedades(destino.marca)
  } catch {
    /* se intenta en el próximo ciclo */
  }
}

function elegir({ vista, filtro = null, materia = null }) {
  if (vista) estado.vista = vista
  estado.filtro = filtro
  estado.materia = materia
  if (lista.value.estado === 'inicial' || lista.value.estado === 'error') cargar()
}

/** Inserta el resultado canónico de publicar una sola vez, al inicio. */
function insertar(hilo) {
  const destino = lista.value
  destino.hilos = [{ motivo: null, respuesta_destacada: null, ...hilo }, ...destino.hilos.filter((p) => p.id !== hilo.id)]
}

function quitar(id) {
  Object.values(estado.listas).forEach((l) => (l.hilos = l.hilos.filter((p) => p.id !== id)))
}

function reiniciar() {
  peticion++
  Object.assign(estado, { vista: 'para_vos', filtro: null, materia: null, listas: {}, contexto: null })
}

let pidiendoContexto = null
function cargarContexto() {
  pidiendoContexto ??= foro.contexto().then((c) => (estado.contexto = c)).catch(() => {}).finally(() => (pidiendoContexto = null))
  return pidiendoContexto
}

alCambiarContenido(({ clase, id, cambios }) => {
  if (clase !== 'hilo') return
  Object.values(estado.listas).forEach((l) => l.hilos.forEach((p) => p.id === id && Object.assign(p, cambios)))
})
// Otra cuenta no hereda el feed de la anterior
let cuenta = null
export function vincularCuenta(id) {
  if (cuenta !== null && cuenta !== id) reiniciar()
  cuenta = id
}

export const useFeed = () => ({ estado, lista, cargar, cargarMas, revisarNovedades, elegir, insertar, quitar, reiniciar, cargarContexto })
