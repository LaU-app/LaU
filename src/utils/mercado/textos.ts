import { hace } from '@/utils/formato'
import type { Order, Product, ProductCondition } from '@/types/marketplace'

export const ESTADOS: Record<ProductCondition, string> = { nuevo: 'Nuevo', como_nuevo: 'Como nuevo', buen_estado: 'Buen estado', aceptable: 'Con uso' }

/** «$8», «$12.50», «Gratis»: los centavos solo cuando existen */
export function precio(valor: string | number | null | undefined): string {
  const n = Number(valor ?? 0)
  if (!n) return 'Gratis'
  return `$${Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
/** En sumas y cobros siempre van los centavos */
export const dinero = (valor: string | number | null | undefined): string => `$${Number(valor ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const cuantos = (n: number, uno: string, varios: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? uno : varios}`
export const nombreCorto = (nombre?: string | null): string => (nombre ?? '').trim().split(/\s+/)[0] || 'quien vende'

/** El ángulo de cada etiqueta sale del producto: distinto entre vecinas y siempre el mismo para él */
export const giroDe = (id: number): number => [-5, 4, -3, 6, -6, 3][Math.abs(id) % 6]

const DIA = new Intl.DateTimeFormat('es-SV', { weekday: 'long', day: 'numeric', month: 'long' })
const HORA = new Intl.DateTimeFormat('es-SV', { hour: 'numeric', minute: '2-digit' })
const CORTA = new Intl.DateTimeFormat('es-SV', { day: 'numeric', month: 'short' })
const inicio = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
/** «hoy, 2:30 p. m.», «mañana, 10:00 a. m.», «jueves 8 de enero, 3:00 p. m.» */
export function cuando(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso), dias = Math.round((inicio(d) - inicio(new Date())) / 86400000)
  const dia = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : dias === -1 ? 'ayer' : DIA.format(d).replace(',', '')
  return `${dia}, ${HORA.format(d).replace(/\s+/g, '\u00a0')}`
}
export const fechaCorta = (iso: string | null | undefined): string => (iso ? CORTA.format(new Date(iso)) : '')
/** Valor para <input type="datetime-local"> en la hora de la persona */
export function paraCampo(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

/** «recién», «hace 3 h», «ayer», «el 12 oct»: para leer en una frase */
export function desde(iso: string | null | undefined): string {
  const t = hace(iso)
  return !t ? '' : t === 'ahora' ? 'recién' : t === 'ayer' ? t : /(min|h|días)$/.test(t) ? `hace ${t}` : `el ${t}`
}
export const lugarDe = (p: Product): string => p.delivery_point || p.universidad?.siglas || p.universidad?.nombre || p.category?.name || ''
export const quienVende = (o: Order): string => o.store?.name || o.seller?.name || 'Quien vende'
