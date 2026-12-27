/** Lo que la persona abrió hace poco. Se queda en este teléfono, separado por cuenta, y no se manda a ningún lado. */
import { reactive } from 'vue'
import { AuthService } from '@/services/auth'
import type { Product } from '@/types/marketplace'

export interface Visto { id: number; name: string; price: string; image: string | null }
const TOPE = 12
const clave = () => `lau-vistos:${AuthService.getUser()?.id ?? 0}`
export const vistos = reactive<Visto[]>([])

export function leerVistos(): void {
  let lista: Visto[] = []
  try { lista = JSON.parse(localStorage.getItem(clave()) || '[]') } catch { /* sin almacenamiento o dañado: arranca vacío */ }
  vistos.splice(0, vistos.length, ...(Array.isArray(lista) ? lista : []).filter((v) => v?.id && v.name).slice(0, TOPE))
}
const guardar = () => { try { localStorage.setItem(clave(), JSON.stringify(vistos)) } catch { /* modo privado: dura lo que dure la pantalla */ } }

export function anotarVisto(p: Product): void {
  leerVistos()
  const i = vistos.findIndex((v) => v.id === p.id)
  if (i >= 0) vistos.splice(i, 1)
  vistos.unshift({ id: p.id, name: p.name, price: p.price, image: p.images?.[0]?.url ?? null })
  vistos.splice(TOPE)
  guardar()
}
export function quitarVisto(id: number): void {
  const i = vistos.findIndex((v) => v.id === id)
  if (i >= 0) { vistos.splice(i, 1); guardar() }
}
export function borrarVistos(): void { vistos.splice(0); guardar() }
