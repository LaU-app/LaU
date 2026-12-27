/**
 * Un solo borrador por cuenta, compartido entre la caja rápida de Inicio y el editor completo.
 * Se guarda en el dispositivo (IndexedDB, con adjuntos) bajo el id de la cuenta: otra sesión no lo ve.
 */
import { computed, reactive, watch } from 'vue'
import localforage from 'localforage'
import { AuthService } from '@/services/auth'
import { uuid } from './uuid'

const almacen = localforage.createInstance({ name: 'lau', storeName: 'borradores' })
export const LIMITES = { titulo: 200, texto: 5000, descripcion: 500, materia: 80, pregunta: 255, opcion: 100, foto: 20 * 1024 * 1024, archivo: 5 * 1024 * 1024 }

const vacio = () => ({
  tipo: 'texto', titulo: '', texto: '', materia: '', visibility: 'public',
  foto: null, archivo: null, cancion: null, opciones: ['', ''], horas: 24,
  client_uuid: uuid(), actualizado: null,
})

const borrador = reactive(vacio())
let cuenta = null
let pausa = false
let espera = null

const tieneContenido = computed(() => Boolean(borrador.titulo.trim() || borrador.texto.trim() || borrador.foto || borrador.archivo || borrador.cancion || borrador.opciones.some((o) => o.trim())))

const llave = (id) => `cuenta:${id}`
// Copia plana: IndexedDB no acepta proxies de Vue
const plano = () => ({ ...borrador, opciones: [...borrador.opciones], cancion: borrador.cancion ? JSON.parse(JSON.stringify(borrador.cancion)) : null, actualizado: Date.now() })

async function guardarYa() {
  clearTimeout(espera)
  if (cuenta === null) return
  if (tieneContenido.value) await almacen.setItem(llave(cuenta), plano())
  else await almacen.removeItem(llave(cuenta))
}

watch(borrador, () => {
  if (pausa || cuenta === null) return
  clearTimeout(espera)
  espera = setTimeout(() => guardarYa().catch(() => {}), 350)
}, { deep: true })

async function reemplazar(datos) {
  pausa = true
  Object.assign(borrador, vacio(), datos ?? {})
  await Promise.resolve()
  pausa = false
}

/** Carga el borrador de la cuenta activa. Si cambió la cuenta, primero vacía el anterior de memoria. */
export async function abrirBorrador() {
  const id = AuthService.getUser()?.id ?? null
  if (id === cuenta) return
  if (cuenta !== null) await guardarYa().catch(() => {})
  cuenta = null
  await reemplazar()
  if (id === null) return
  const guardado = await almacen.getItem(llave(id)).catch(() => null)
  // Si la persona empezó a escribir mientras cargaba, gana lo que escribió
  if (guardado && !tieneContenido.value) await reemplazar(guardado)
  cuenta = id
  if (tieneContenido.value) guardarYa().catch(() => {})
}

export async function descartarBorrador() {
  await reemplazar()
  if (cuenta !== null) await almacen.removeItem(llave(cuenta)).catch(() => {})
}

window.addEventListener('study-account-changed', () => abrirBorrador())
window.addEventListener('pagehide', () => guardarYa().catch(() => {}))

export function useBorrador() {
  abrirBorrador()
  return { borrador, tieneContenido, descartarBorrador, guardarYa }
}
