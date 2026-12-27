/** El maquilishuat de la mesa: florece con el tiempo que estudian entre todos. Como el de verdad, da la flor sin hojas. */
import type { FotoMesa } from '@/types/mesa'

export const MINUTOS_POR_FLOR = 4
export const FLORES = 96
export const floresDe = (segundos: number) => Math.min(FLORES, Math.floor(segundos / 60 / MINUTOS_POR_FLOR))

/** Lo guardado más lo que corre ahora: la flor sale en el momento, sin esperar a que termine el bloque */
export function segundosEnVivo(mesa: Pick<FotoMesa, 'segundos' | 'miembros'>, ahora: number) {
  return mesa.miembros.reduce((suma, m) => suma + (m.enfocado_desde && m.enfocado_hasta && !m.pausa ? Math.max(0, Math.min(ahora, Date.parse(m.enfocado_hasta)) - Date.parse(m.enfocado_desde)) / 1000 : 0), mesa.segundos)
}

/* Las ramas y dónde nace cada flor, en un lienzo de 400 × 230. Siempre las mismas: el árbol es el mismo para todos */
export const RAMAS = 'M200 232C196 190 198 168 192 146M192 150C176 128 148 122 116 118M150 122C136 104 112 94 84 92M118 118C96 118 72 126 50 124M194 152C204 126 232 118 268 116M236 118C252 98 282 90 314 90M270 116C298 116 326 124 350 120M192 148C190 118 196 88 186 58M190 104C170 88 158 66 156 42M192 96C212 80 232 62 246 40M188 70C176 54 178 38 172 26M246 116C240 98 246 80 262 62'
const azar = (semilla: number) => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646
export const COPA = [[56, 116, 34, 20], [96, 88, 36, 24], [150, 52, 36, 26], [196, 36, 34, 24], [250, 46, 36, 26], [308, 86, 36, 24], [346, 114, 32, 20], [130, 108, 30, 16], [272, 104, 30, 16], [204, 78, 36, 24]]
export const BROTES = (() => {
  const al = azar(20261227)
  return Array.from({ length: FLORES }, (_, i) => { const [x, y, a, b] = COPA[(i * 7) % COPA.length], g = al() * Math.PI * 2, r = Math.sqrt(al()); return { x: +(x + Math.cos(g) * a * r).toFixed(1), y: +(y + Math.sin(g) * b * r).toFixed(1), t: +(0.8 + al() * 0.5).toFixed(2), g: Math.round(al() * 72), c: i % 4 } })
})()
