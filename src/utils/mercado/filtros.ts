import type { ProductFilters } from '@/services/marketplaceService'
import type { ProductCondition } from '@/types/marketplace'

export type Orden = 'recientes' | 'barato' | 'caro'
export interface Filtros { buscar: string; categoria: string | null; campus: number | null; estados: ProductCondition[]; min: number | null; max: number | null; orden: Orden }
export const VACIOS = (): Filtros => ({ buscar: '', categoria: null, campus: null, estados: [], min: null, max: null, orden: 'recientes' })
export const ORDENES: { id: Orden; texto: string }[] = [{ id: 'recientes', texto: 'Recientes' }, { id: 'barato', texto: 'Baratos' }, { id: 'caro', texto: 'Caros' }]
/** Los mismos tramos que cuenta la API en products/facets */
export const PASOS = [0, 2, 5, 10, 15, 20, 30, 50, 80, 120, 200]

export const rangoDe = ({ min, max }: Pick<Filtros, 'min' | 'max'>): string =>
  min && max !== null ? `$${min} a $${max}` : max !== null ? `hasta $${max}` : min ? `desde $${min}` : ''
export const paraApi = (f: Filtros): ProductFilters => ({
  search: f.buscar.trim() || undefined, category: f.categoria ?? undefined, universidad_id: f.campus ?? undefined,
  condition: f.estados.join(',') || undefined, min_price: f.min ?? undefined, max_price: f.max ?? undefined,
  ...(f.orden === 'recientes' ? {} : { sort_by: 'price' as const, sort_order: f.orden === 'barato' ? 'asc' as const : 'desc' as const }),
})
/** Los que se ven en el botón: buscar, categoría y campus tienen su propio control a la vista */
export const cuantosPuestos = (f: Filtros): number => (f.estados.length ? 1 : 0) + (f.min || f.max !== null ? 1 : 0) + (f.orden !== 'recientes' ? 1 : 0)
