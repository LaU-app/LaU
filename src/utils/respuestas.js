/** Operaciones sobre el árbol de respuestas. Devuelven copias: no mutan lo que se está leyendo. */
export const contarRespuestas = (lista = []) => lista.reduce((n, c) => n + 1 + contarRespuestas(c.children ?? []), 0)

const util = (c) => c.utilidades_count ?? 0
export function ordenarRespuestas(lista, orden) {
  const copia = [...lista]
  return orden === 'recientes'
    ? copia.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    : copia.sort((a, b) => util(b) - util(a) || (a.created_at < b.created_at ? -1 : 1))
}

export function quitarRespuesta(lista, id) {
  return lista.filter((c) => c.id !== id).map((c) => (c.children?.length ? { ...c, children: quitarRespuesta(c.children, id) } : c))
}

/** Inserta bajo su padre (o en la raíz) una sola vez, aunque llegue por HTTP y por recarga. */
export function agregarRespuesta(lista, nueva) {
  const limpia = quitarRespuesta(lista, nueva.id)
  if (!nueva.parent_id) return [...limpia, nueva]
  let puesta = false
  const bajar = (ramas) => ramas.map((c) => {
    if (c.id === nueva.parent_id) {
      puesta = true
      return { ...c, children: [...(c.children ?? []), nueva] }
    }
    return c.children?.length ? { ...c, children: bajar(c.children) } : c
  })
  const resultado = bajar(limpia)
  return puesta ? resultado : [...resultado, nueva]
}
