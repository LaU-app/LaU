/**
 * El reloj de una mesa. Nadie lo hace correr: con la hora de inicio y el ritmo, en qué fase están todos es una cuenta, y por
 * eso todos ven lo mismo. Es la misma de LaUapi (RelojDeMesa); las dos se prueban con tests/unit/fixtures/reloj-mesa.json.
 */
import type { FotoMesa, Momento, RitmoMesa } from '@/types/mesa'

const MIN = 60000
export function momentoDe(empezo: number, ritmo: RitmoMesa, ahora: number): Momento {
  if (ahora < empezo) return { fase: 'cuenta', bloque: 0, empieza: ahora, termina: empezo }
  const [enfoque, corto, largo] = [ritmo.enfoque * MIN, ritmo.corto * MIN, ritmo.largo * MIN]
  const vuelta = ritmo.ciclos * enfoque + (ritmo.ciclos - 1) * corto + largo, vueltas = Math.floor((ahora - empezo) / vuelta)
  let desde = empezo + vueltas * vuelta
  for (let i = 1; ; i++) {
    const ultimo = i >= ritmo.ciclos
    for (const [fase, dura] of [['enfoque', enfoque], ultimo ? ['largo', largo] : ['corto', corto]] as ['enfoque' | 'corto' | 'largo', number][]) {
      if (ahora < desde + dura) return { fase, bloque: vueltas * ritmo.ciclos + i, empieza: desde, termina: desde + dura }
      desde += dura
    }
  }
}
export const momentoDeMesa = (mesa: Pick<FotoMesa, 'empezo_en' | 'ritmo'>, ahora: number): Momento | null => (mesa.empezo_en ? momentoDe(Date.parse(mesa.empezo_en), mesa.ritmo, ahora) : null)
export const enReloj = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
