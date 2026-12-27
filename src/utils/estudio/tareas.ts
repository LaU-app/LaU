/** Fechas y grupos de las tareas, siempre en hora de El Salvador. */
import tasksService from '@/services/tasksService'
import { calendarValue } from '../studyPresentation'

export interface Tarea { id?: number; uuid_cliente?: string; title: string; description?: string | null; status: string; priority: string; due_date?: string | null; estimated_pomodoros?: number | null; completed_pomodoros?: number; completed_at?: string | null; created_at?: string }
const DIA = 86400000
/** «2026-09-18» del momento dado */
export const diaDe = (valor: string | number | Date = Date.now()) => calendarValue(new Date(valor).toISOString())!.slice(0, 10)
export const sumarDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10)
export const diasHasta = (dia: string, hoy = diaDe()) => Math.round((Date.parse(`${dia}T12:00:00Z`) - Date.parse(`${hoy}T12:00:00Z`)) / DIA)
/** Una tarea rápida vence al final del día elegido */
export const finDelDia = (dia: string) => new Date(`${dia}T23:59:00-06:00`).toISOString()
export const cerrada = (t: Tarea) => t.status === 'completed' || t.status === 'cancelled'
const nombre = (dia: string, opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-SV', { timeZone: 'UTC', ...opciones }).format(new Date(`${dia}T12:00:00Z`)).replace('.', '')
export const nombreDia = (dia: string) => nombre(dia, { weekday: 'long', day: 'numeric', month: 'long' })
export const letraDia = (dia: string) => nombre(dia, { weekday: 'short' }).slice(0, 3)

/** Cómo se dice una fecha: Venció ayer, Hoy, Mañana, El viernes, 3 oct */
export function cuando(fecha?: string | null, ahora = Date.now()) {
  if (!fecha) return ''
  const n = diasHasta(diaDe(fecha), diaDe(ahora))
  if (n < -1) return `Venció hace ${-n} días`
  if (n === -1) return 'Venció ayer'
  if (n === 0) return Date.parse(fecha) < ahora ? 'Venció hoy' : 'Hoy'
  if (n === 1) return 'Mañana'
  return n < 7 ? `El ${nombre(diaDe(fecha), { weekday: 'long' })}` : nombre(diaDe(fecha), { day: 'numeric', month: 'short' })
}
export const vencida = (t: Tarea, ahora = Date.now()) => !cerrada(t) && Boolean(t.due_date) && Date.parse(t.due_date!) < ahora

const GRUPOS = [['vencidas', 'Se te pasaron'], ['hoy', 'Para hoy'], ['semana', 'Esta semana'], ['despues', 'Más adelante'], ['sin', 'Sin fecha'], ['listas', 'Listas']] as const
export function agrupar(tareas: Tarea[], ahora = Date.now()) {
  const hoy = diaDe(ahora), grupos = new Map<string, Tarea[]>()
  for (const t of tareas) {
    const n = t.due_date ? diasHasta(diaDe(t.due_date), hoy) : null
    const g = cerrada(t) ? 'listas' : n === null ? 'sin' : vencida(t, ahora) ? 'vencidas' : n === 0 ? 'hoy' : n < 7 ? 'semana' : 'despues'
    grupos.set(g, [...(grupos.get(g) ?? []), t])
  }
  return GRUPOS.filter(([id]) => grupos.has(id)).map(([id, titulo]) => ({ id, titulo, tareas: grupos.get(id)! }))
}

/** Con solo el título alcanza; el resto se completa después. offline: quedó en este dispositivo hasta tener conexión */
export const crearTarea = (datos: Partial<Tarea>) => tasksService.createTask({ priority: 'medium', estimated_pomodoros: 1, ...datos }) as unknown as Promise<{ data: Tarea; offline?: boolean }>
