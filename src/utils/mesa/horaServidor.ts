/**
 * La hora del servidor vista desde este dispositivo. Un teléfono con el reloj corrido vería otra cuenta regresiva: cada
 * respuesta trae la hora, y la que menos tardó en ir y volver es la que menos se equivoca.
 */
let desfase = 0, mejorViaje = Infinity
export function anotarHora(servidor: string | undefined, salio: number, llego: number) {
  const hora = Date.parse(servidor ?? '')
  if (!Number.isFinite(hora)) return
  const viaje = llego - salio
  // La mejor medida envejece: si el reloj del equipo se ajusta, en unos minutos manda una nueva
  if (viaje <= mejorViaje * 1.15 || Math.abs(hora - (salio + viaje / 2) - desfase) > viaje + 1500) { desfase = hora - (salio + viaje / 2); mejorViaje = viaje } else mejorViaje *= 1.05
}
export const ahoraServidor = () => Date.now() + desfase
export const olvidarHora = () => { desfase = 0; mejorViaje = Infinity }
