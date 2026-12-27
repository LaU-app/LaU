/** Cómo está cada persona, según lo último que se sabe de ella */
import type { Miembro, Momento } from '@/types/mesa'

export type Estado = 'enfoque' | 'pausa' | 'descanso' | 'presente' | 'ausente'
const AUSENTE = 150000 // igual que config('mesas.ausente_segundos')
export function estadoDe(m: Miembro, momento: Momento | null, ahora: number): Estado {
  const enBloque = Boolean(m.enfocado_hasta && Date.parse(m.enfocado_hasta) > ahora)
  if (m.pausa) return 'pausa'
  if (enBloque) return 'enfoque'
  if (ahora - Date.parse(m.visto_en) > AUSENTE) return 'ausente'
  return momento && (momento.fase === 'corto' || momento.fase === 'largo') ? 'descanso' : 'presente'
}
export const TEXTO_ESTADO: Record<Estado, string> = { enfoque: 'en enfoque', pausa: 'en pausa', descanso: 'en descanso', presente: 'en la mesa', ausente: 'se levantó un momento' }
export const nombreCorto = (nombre: string) => nombre.trim().split(/\s+/)[0]
