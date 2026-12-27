import { describe, expect, it, vi } from 'vitest'
vi.mock('@/services/tasksService', () => ({ default: {} }))
import { agrupar, cuando, diaDe, diasHasta, finDelDia, sumarDias, vencida, type Tarea } from '@/utils/estudio/tareas'
// Viernes 18 de septiembre de 2026, 9 de la noche en El Salvador: en UTC ya es sábado
const ahora = Date.parse('2026-09-19T03:00:00Z')
const t = (title: string, due_date: string | null, status = 'pending'): Tarea => ({ title, due_date, status, priority: 'medium' })
describe('Fechas y grupos de tareas', () => {
  it('cuenta los días en hora de El Salvador, no en UTC', () => {
    expect(diaDe(ahora)).toBe('2026-09-18')
    expect(finDelDia('2026-09-18')).toBe('2026-09-19T05:59:00.000Z')
    expect(cuando(finDelDia('2026-09-18'), ahora)).toBe('Hoy')
    expect(cuando(finDelDia('2026-09-19'), ahora)).toBe('Mañana')
    expect(cuando(finDelDia('2026-09-21'), ahora)).toBe('El lunes')
    expect(cuando(finDelDia('2026-10-03'), ahora)).toBe('3 oct')
    expect(cuando(null, ahora)).toBe('')
  })
  it('avisa lo que se pasó, también si venció hace unas horas', () => {
    expect(cuando('2026-09-19T01:00:00Z', ahora)).toBe('Venció hoy')
    expect(cuando(finDelDia('2026-09-17'), ahora)).toBe('Venció ayer')
    expect(cuando(finDelDia('2026-09-10'), ahora)).toBe('Venció hace 8 días')
    expect(vencida(t('a', finDelDia('2026-09-17'), 'completed'), ahora)).toBe(false)
  })
  it('suma días cruzando meses y años', () => {
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02')
    expect(diasHasta('2027-01-02', '2026-12-30')).toBe(3)
  })
  it('agrupa por urgencia, sin grupos vacíos y con lo cerrado al final', () => {
    const r = agrupar([t('lista', finDelDia('2026-09-01'), 'completed'), t('hoy', finDelDia('2026-09-18')), t('tarde', '2026-09-18T20:00:00Z'), t('martes', finDelDia('2026-09-22')), t('libre', null), t('en una semana', finDelDia('2026-09-25'))], ahora)
    expect(r.map((g) => [g.id, g.tareas.map((x) => x.title)])).toEqual([['vencidas', ['tarde']], ['hoy', ['hoy']], ['semana', ['martes']], ['despues', ['en una semana']], ['sin', ['libre']], ['listas', ['lista']]])
  })
})
