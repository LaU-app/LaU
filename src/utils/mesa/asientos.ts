/**
 * Dónde se sienta cada quien. El reloj es la mesa: los lugares van por el borde de arriba, repartidos parejo a los dos lados.
 * Medidas relativas al radio del reloj, con (0, 0) en su centro; «ancho» es el del retrato.
 */
export interface Asiento { x: number; y: number; ancho: number; giro: number; tarjeta: { x: number; y: number } }
const APERTURA = [0, 0, 78, 122, 150, 172, 194, 210, 224] // grados que ocupa el grupo, según cuántos son
const ANCHO = [0, 1.36, 1.2, 1.02, 0.92, 0.84, 0.78, 0.72, 0.68]
function lugar(grados: number, ancho: number): Asiento {
  const a = (grados * Math.PI) / 180, lado = Math.abs(Math.sin(a))
  // Un poco más lejos a los costados, para que nadie tape el tiempo. La tarjeta va en la base del retrato: nunca sobre la cara
  const x = Math.sin(a) * (1.02 + 0.18 * lado), y = -Math.cos(a) * 0.98 - ancho * 0.5
  return { x, y, ancho, giro: grados * 0.07, tarjeta: { x: x * 0.95, y: y + ancho * 0.6 - 0.05 } }
}
/** El lugar para quien falta: al lado del último, sin correr a nadie. Con seis o más ya no entra: se invita desde arriba */
export const asientoLibre = (cuantos: number): Asiento | null => (cuantos > 0 && cuantos < 6 ? lugar(cuantos === 1 ? 66 : Math.min(108, APERTURA[cuantos] / 2 + 40 - cuantos * 2), 0.66) : null)
export function asientos(cuantos: number): Asiento[] {
  const n = Math.min(8, Math.max(0, cuantos))
  return Array.from({ length: n }, (_, i) => lugar(n === 1 ? 0 : -APERTURA[n] / 2 + (APERTURA[n] / (n - 1)) * i, ANCHO[n]))
}
/** Quien mira queda al centro; el resto, por orden de llegada, hacia afuera y alternando lados */
export function enSuLugar<T extends { id: number }>(gente: T[], yo: number | null): (T | null)[] {
  const orden = [...gente].sort((a, b) => Number(b.id === yo) - Number(a.id === yo)), sale: (T | null)[] = Array(orden.length).fill(null)
  const centro = Math.floor((orden.length - 1) / 2)
  orden.forEach((p, i) => { sale[centro + (i % 2 ? (i + 1) / 2 : -i / 2)] = p })
  return sale
}
