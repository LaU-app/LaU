/** Contratos de LaUapi: docs/mesas.md */
export interface RitmoMesa { enfoque: number; corto: number; largo: number; ciclos: number }
export interface Persona { id: number; name: string; username: string; imagen_url: string | null; retrato?: Record<string, any> | null }
export interface Miembro extends Persona {
  tema: string | null
  pausa: boolean
  visto_en: string
  enfocado_desde: string | null
  /** Mientras no pase esta hora está en un bloque, aunque tenga el teléfono bloqueado */
  enfocado_hasta: string | null
  segundos: number
}
interface DatosMesa { codigo: string; nombre: string; anfitrion_id: number; visible: boolean; empezo_en: string | null; cerrada: boolean; tope: number }
export interface FotoMesa extends DatosMesa { ritmo: RitmoMesa; miembros: Miembro[]; segundos: number; bloques: number; hecha_en: number }
export interface ResumenMesa extends DatosMesa { personas: Persona[]; fase: Fase | null }
export type Fase = 'cuenta' | 'enfoque' | 'corto' | 'largo'
/** Tiempos en milisegundos del servidor */
export interface Momento { fase: Fase; bloque: number; empieza: number; termina: number }
export interface DatosAbrir { nombre: string; visible: boolean; enfoque_min: number; corto_min: number; largo_min: number; ciclos: number }
export type Motivo = 'llego' | 'se_fue' | 'arranco' | 'detuvo' | 'ajuste' | 'estado' | 'bloque'
export interface CambioMesa { mesa: FotoMesa; motivo: Motivo; quien: number | null }
export interface GestoMesa { de: number; para: number | null; tipo: string }
