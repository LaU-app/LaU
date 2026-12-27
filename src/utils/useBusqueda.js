/**
 * Búsqueda con espera corta, cancelación de respuestas viejas y páginas sin repetidos.
 * `buscar(criterio, pagina, signal)` devuelve { data, hayMas }.
 */
import { reactive } from 'vue'

export function crearBusqueda(buscar, { espera = 300 } = {}) {
  const b = reactive({ items: [], estado: 'inicial', error: null, hayMas: false, pagina: 1, cargandoMas: false })
  let criterio = null
  let reloj = null
  let control = null

  async function correr() {
    control?.abort()
    const mio = (control = new AbortController())
    b.estado = b.items.length ? 'actualizando' : 'cargando'
    b.error = null
    try {
      const r = await buscar(criterio, 1, mio.signal)
      if (mio !== control) return // llegó tarde: ya se buscó otra cosa
      Object.assign(b, { items: r.data, hayMas: r.hayMas, pagina: 1, estado: 'listo' })
    } catch (e) {
      if (mio !== control || mio.signal.aborted) return
      Object.assign(b, { items: [], hayMas: false, error: e, estado: 'error' })
    }
  }
  function pedir(nuevo, { ya = false } = {}) {
    criterio = nuevo
    clearTimeout(reloj)
    if (ya) return correr()
    reloj = setTimeout(correr, espera)
  }
  async function mas() {
    if (!b.hayMas || b.cargandoMas || b.estado !== 'listo') return
    const mio = control
    b.cargandoMas = true
    b.error = null
    try {
      const r = await buscar(criterio, b.pagina + 1, mio.signal)
      if (mio !== control) return
      const vistos = new Set(b.items.map((x) => x.id))
      b.items = [...b.items, ...r.data.filter((x) => !vistos.has(x.id))]
      Object.assign(b, { pagina: b.pagina + 1, hayMas: r.hayMas })
    } catch (e) {
      if (mio === control) b.error = e
    } finally {
      b.cargandoMas = false
    }
  }
  function limpiar() {
    clearTimeout(reloj)
    control?.abort()
    control = null
    Object.assign(b, { items: [], estado: 'inicial', error: null, hayMas: false, pagina: 1 })
  }
  return { b, pedir, mas, limpiar, reintentar: correr }
}
