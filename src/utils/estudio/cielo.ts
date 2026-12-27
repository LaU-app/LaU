/** El cielo de Estudio sigue la hora real de El Salvador */
import { STUDY_TIMEZONE } from '@/utils/studyPresentation'

export type Cielo = 'manana' | 'dia' | 'tarde' | 'noche' | 'foco' | 'corto' | 'largo'
export const horaLocal = () => Number(new Intl.DateTimeFormat('en-US', { timeZone: STUDY_TIMEZONE, hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
export const cieloDeHora = (h: number): 'manana' | 'dia' | 'tarde' | 'noche' => (h < 5 || h >= 18 ? 'noche' : h < 11 ? 'manana' : h < 16 ? 'dia' : 'tarde')
