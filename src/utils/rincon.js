/** El rincón del perfil: tapa y objetos que flotan alrededor del retrato. Posiciones en % del escenario. */
import { STICKERS } from './stickers'

export const TAPAS = {
  morado: { texto: 'Morado LaU', color: '#8a2be2' }, azul: { texto: 'Azul', color: '#0054e9' }, verde: { texto: 'Verde', color: '#0f9d58' },
  naranja: { texto: 'Naranja', color: '#ff6b35' }, rosa: { texto: 'Rosa', color: '#ff4f8b' }, noche: { texto: 'Noche', color: '#1a1530' },
}
export const ESTILOS_TEXTO = [
  { id: 'papel', texto: 'Papel' }, { id: 'pastilla', texto: 'Pastilla' }, { id: 'globo', texto: 'Globo' }, { id: 'titular', texto: 'Titular' },
]
export const COLORES_TEXTO = ['#fffdf5', '#ffd23f', '#ff6b35', '#ff5c8a', '#8a2be2', '#0054e9', '#2dd55b', '#15121c']
export const TOPE = 12
export const TOPE_TEXTO = 28

/** estilo guarda forma y color juntos: «pastilla3» */
export const partirEstilo = (estilo) => {
  const [, forma, n] = /^([a-z]+)(\d)?$/.exec(estilo ?? '') ?? []
  return { forma: ESTILOS_TEXTO.some((e) => e.id === forma) ? forma : 'papel', color: COLORES_TEXTO[n] ? Number(n) : 0 }
}
/** Lo que sale volando al tocar una pieza: su id del catálogo o la dirección de su imagen */
export const imagenesDe = (objetos) => objetos.filter((o) => o.tipo !== 'texto').map((o) => o.url ?? o.valor)
export const idNuevo = () => `o${Math.random().toString(36).slice(2, 10)}`

/* Lugares que no tapan la cara, el nombre ni los botones */
const HUECOS = [[13, 66, -10], [87, 60, 9], [15, 34, 8], [85, 33, -8], [18, 93, 5], [82, 93, -6]]
/** Quien todavía no decoró tiene igual un rincón: sus piezas, su universidad y lo que le interesa */
export function rinconDe(persona) {
  if (persona?.rincon?.objetos) return { tapa: TAPAS[persona.rincon.tapa] ? persona.rincon.tapa : 'morado', objetos: persona.rincon.objetos.filter((o) => o.tipo === 'texto' || o.url || (o.tipo === 'sticker' && STICKERS[o.valor])) }
  const n = Number(persona?.id) || 0, extras = ['estrella', 'cerezas', 'rayo', 'flor', 'foco', 'nota']
  const piezas = (persona?.piezas ?? []).filter((p) => STICKERS[p])
  const L = [...piezas, extras[n % 6], extras[(n + 2) % 6]].slice(0, 4).map((valor) => ({ tipo: 'sticker', valor }))
  const siglas = persona?.universidad?.siglas || null, interes = persona?.intereses?.find((i) => i.length <= 18)
  if (siglas) L.push({ tipo: 'texto', valor: siglas.slice(0, TOPE_TEXTO), estilo: 'pastilla1' })
  if (interes) L.push({ tipo: 'texto', valor: interes, estilo: 'papel0' })
  return { tapa: 'morado', objetos: L.map((o, i) => ({ id: `d${i}`, x: HUECOS[i][0], y: HUECOS[i][1], giro: HUECOS[i][2], escala: 1, ...o })) }
}
