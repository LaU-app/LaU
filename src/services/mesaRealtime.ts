/** El canal de una mesa. Quien lo usa no sabe de Pusher: recibe cambios y gestos, y una función para soltarlo. */
import { alCambiarConexion, getEcho } from './tiempoReal'
import type { CambioMesa, GestoMesa } from '@/types/mesa'

export interface Oyente {
  cambio: (c: CambioMesa) => void
  gesto: (g: GestoMesa) => void
  /** Si lo que pasa en la mesa está llegando: hay conexión y el canal nos dejó entrar */
  enLinea: (si: boolean) => void
}
export function escucharMesa(codigo: string, oyente: Oyente): () => void {
  const nombre = `mesa.${codigo}`, canal = (getEcho() as any).private(nombre)
  let conectado = false, dentro = false
  const contar = () => oyente.enLinea(conectado && dentro)
  canal.listen('.mesa.cambio', oyente.cambio).listen('.mesa.gesto', oyente.gesto)
  canal.subscribed(() => { dentro = true; contar() }).error(() => { dentro = false; contar() })
  const soltarConexion = alCambiarConexion((estado: string) => { conectado = estado === 'connected'; contar() })
  return () => { soltarConexion(); (getEcho() as any).leave(nombre) }
}
