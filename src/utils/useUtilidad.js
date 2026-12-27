/**
 * «Me sirve» optimista y reversible.
 *
 * - El toque cambia la interfaz al instante; el servidor confirma el estado y el conteo.
 * - Los toques rápidos se resumen: solo se envía el último estado deseado, en orden.
 * - Si falla, vuelve al último estado confirmado.
 * - El cambio se comparte con las otras copias del mismo contenido (feed, hilo, búsqueda).
 */
import { reactive } from 'vue'
import foro from '@/services/foroService'

const enCurso = new Map()
const oyentes = new Set()

/** Suscribe a cambios de contenido: { clase, id, cambios }. Devuelve la función para soltarla. */
export function alCambiarContenido(fn) {
  oyentes.add(fn)
  return () => oyentes.delete(fn)
}
export function emitirCambio(clase, id, cambios) {
  oyentes.forEach((fn) => fn({ clase, id, cambios }))
}

const aplicar = (objeto, clase, estado) => {
  const cambios = { user_marco_util: estado.marcada, utilidades_count: Math.max(0, estado.utilidades_count) }
  Object.assign(objeto, cambios)
  emitirCambio(clase, objeto.id, cambios)
}

export async function alternarUtil(objeto, clase, { enviar = foro.marcarUtil } = {}) {
  const clave = `${clase}:${objeto.id}`
  let op = enCurso.get(clave)
  const confirmado = op?.confirmado ?? { marcada: Boolean(objeto.user_marco_util), utilidades_count: objeto.utilidades_count || 0 }
  const deseado = !(op ? op.deseado : confirmado.marcada)
  aplicar(objeto, clase, { marcada: deseado, utilidades_count: confirmado.utilidades_count + (deseado ? 1 : 0) - (confirmado.marcada ? 1 : 0) })

  if (op) {
    op.deseado = deseado
    return op.promesa
  }

  op = reactive({ deseado, confirmado })
  enCurso.set(clave, op)
  op.promesa = (async () => {
    try {
      while (op.deseado !== op.confirmado.marcada) {
        op.confirmado = await enviar(clase, objeto.id, op.deseado)
      }
      aplicar(objeto, clase, op.confirmado)
      return { ok: true, ...op.confirmado }
    } catch (error) {
      aplicar(objeto, clase, op.confirmado)
      return { ok: false, error }
    } finally {
      enCurso.delete(clave)
    }
  })()
  return op.promesa
}

export async function alternarGuardado(post, { enviar = foro.guardar } = {}) {
  const antes = Boolean(post.user_guardo)
  const poner = (valor) => {
    post.user_guardo = valor
    emitirCambio('hilo', post.id, { user_guardo: valor })
  }
  poner(!antes)
  try {
    poner(await enviar(post.id, !antes))
    return { ok: true, guardado: post.user_guardo }
  } catch (error) {
    poner(antes)
    return { ok: false, error }
  }
}
