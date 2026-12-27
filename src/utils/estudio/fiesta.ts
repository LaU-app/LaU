/** Las partículas de LaU, con tipos */
import * as particulas from '../particulas'
type Fiesta = { stickers?: string[]; cantidad?: number; fuerza?: number; papelitos?: boolean }
export const estallar = particulas.estallar as unknown as (origen: Element | Event | null, opciones?: Fiesta) => void
export const lluvia = particulas.lluvia as unknown as (opciones?: Fiesta) => void
