/**
 * Cómo se acopla tu temporizador al reloj de la mesa. Tu tiempo sigue siendo tuyo (racha, meta, ranking, tareas): la mesa solo
 * dice cuándo empieza y termina cada bloque. Es una decisión pura; quien la ejecuta es useMesa.
 */
import type { Momento } from '@/types/mesa'
import type { TimerState } from '@/types/study'

export type Paso = 'empezar' | 'dejar-descanso' | 'cerrar' | null
export interface Situacion {
  momento: Momento | null
  timer: Pick<TimerState, 'session' | 'status' | 'phase' | 'startUuid' | 'pending' | 'deadline'>
  /** Ya se sumó (o decidió no seguir) en este bloque: no se lo vuelve a meter a la fuerza */
  yaEstuvo: boolean
}
export function decidir({ momento, timer, yaEstuvo }: Situacion): Paso {
  const conMesa = Boolean(timer.session?.ends_at)
  if (momento?.fase !== 'enfoque') {
    if (!conMesa || timer.status === 'recovery') return null
    // Detuvieron la mesa (o ya arranca otra ronda): se guarda lo hecho. Si solo terminó el bloque, el temporizador cierra solo, con su timbre
    return !momento || momento.fase === 'cuenta' || timer.status === 'paused' ? 'cerrar' : null
  }
  if (timer.session || timer.pending || timer.startUuid || yaEstuvo || timer.status === 'recovery') return null
  if (timer.phase !== 'focus') return 'dejar-descanso' // venía de un descanso propio
  return timer.status === 'idle' ? 'empezar' : null
}
export const marcaDeBloque = (codigo: string, empezoEn: string | null, bloque: number) => `${codigo}:${empezoEn}:${bloque}`
