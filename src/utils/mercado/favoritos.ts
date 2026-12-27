/** Favoritos del Marketplace: viven en la cuenta (API) y se pintan al instante; si la red falla, el corazón vuelve atrás. */
import { computed, reactive } from 'vue'
import marketplaceService from '@/services/marketplaceService'
import { AuthService } from '@/services/auth'
import { avisar } from '@/utils/useAvisos'

const ids = reactive(new Set<number>())
let cuenta: number | null | undefined
let pedido: Promise<void> | null = null
const enCamino = new Map<number, Promise<void>>()

/** Trae la lista una vez por cuenta */
export function cargarFavoritos(otraVez = false): Promise<void> {
  const id = AuthService.isAuthenticated() ? AuthService.getUser()?.id ?? null : null
  if (id === cuenta && pedido && !otraVez) return pedido
  if (id !== cuenta) ids.clear()
  cuenta = id
  pedido = id
    ? marketplaceService.favoriteIds().then((lista) => { if (cuenta !== id) return; ids.clear(); lista.forEach((n) => ids.add(n)) }).catch(() => { pedido = null })
    : Promise.resolve()
  return pedido
}
if (typeof window !== 'undefined') window.addEventListener('study-account-changed', () => void cargarFavoritos())

export const favoritos = {
  ids,
  total: computed(() => ids.size),
  tiene: (id: number) => ids.has(id),
  /** Devuelve el estado que quedó en pantalla. Los toques seguidos se ordenan: manda el último. */
  async alternar(id: number): Promise<boolean> {
    const guardar = !ids.has(id)
    if (guardar) ids.add(id)
    else ids.delete(id)
    const turno = (enCamino.get(id) ?? Promise.resolve()).then(async () => {
      if (ids.has(id) !== guardar) return
      try { await marketplaceService.setFavorite(id, guardar) }
      catch {
        if (ids.has(id) !== guardar) return
        if (guardar) ids.delete(id)
        else ids.add(id)
        avisar(guardar ? 'No pudimos guardarlo. Probá de nuevo.' : 'No pudimos quitarlo. Probá de nuevo.', { error: true })
      }
    })
    enCamino.set(id, turno)
    void turno.finally(() => { if (enCamino.get(id) === turno) enCamino.delete(id) })
    await turno
    return ids.has(id)
  },
}
