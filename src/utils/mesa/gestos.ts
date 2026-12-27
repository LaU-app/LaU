/** Lo que se puede mandar en la mesa. La misma lista cerrada que valida LaUapi (config/mesas.php). */
export const GESTOS = [
  { tipo: 'cafe', texto: 'Un cafecito', sticker: 'taza' }, { tipo: 'fuerza', texto: 'Fuerza', sticker: 'emfuego' }, { tipo: 'aplauso', texto: '¡Bravo!', sticker: 'emfiesta' },
  { tipo: 'corazon', texto: 'Cariño', sticker: 'emcorazon' }, { tipo: 'pupusa', texto: 'Una pupusa', sticker: 'pupusa' }, { tipo: 'risa', texto: 'Risa', sticker: 'emrisa' },
]
export const FRASES = [
  { tipo: 'dale', texto: '¡Dale, dale!' }, { tipo: 'yacasi', texto: 'Ya casi' }, { tipo: 'metrabe', texto: 'Me trabé' }, { tipo: 'termine', texto: '¡Terminé!' }, { tipo: 'vuelvo', texto: 'Ya vuelvo' }, { tipo: 'shh', texto: 'Shhh' },
]
export const gestoDe = (tipo: string) => GESTOS.find((g) => g.tipo === tipo) ?? null
export const fraseDe = (tipo: string) => FRASES.find((f) => f.tipo === tipo)?.texto ?? null
