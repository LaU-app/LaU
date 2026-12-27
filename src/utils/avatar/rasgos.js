/**
 * Catálogo de los avatares de LaU. Cada rasgo es un nombre corto que viaja en `retrato.rasgos`; lo que no se reconoce
 * vuelve al valor del modelo, así una versión nueva nunca rompe un avatar viejo.
 */
export const PIELES = ['#ffdcc6', '#e9c0b8', '#f1af8c', '#d9966a', '#b5714a', '#8a5034', '#613828']
export const COLORES_PELO = ['#0d0b12', '#4a2a1c', '#8b4a1f', '#c98236', '#f5c451', '#d8472b', '#8a2be2', '#2b5cff', '#ff6fa8', '#17a866', '#d8d3e0']
export const COLORES_ROPA = ['#fff4e2', '#ffc93d', '#ff6b35', '#ff5c8a', '#8a2be2', '#0054e9', '#12b76a', '#1d2233']
export const FONDOS = ['#69abff', '#ffd23f', '#3fd07f', '#ff8a57', '#ff9cc2', '#b38bff', '#5fd9e6', '#ffe9c7']

const opciones = (o) => Object.entries(o).map(([id, texto]) => ({ id, texto }))
export const RASGOS = {
  pelo: { titulo: 'Peinado', opciones: opciones({ ondas: 'Ondas largas', largo: 'Lacio largo', rizado: 'Rizado grande', afro: 'Afro', fleco: 'Melena con fleco', colochos: 'Colochos cortos', corto: 'Corto de lado', copete: 'Copete', rapado: 'Rapado', trenzas: 'Trenzas', mono: 'Moño alto', cola: 'Cola de caballo', medio: 'Media melena', velo: 'Velo', sin: 'Sin pelo' }) },
  colorPelo: { titulo: 'Color', colores: COLORES_PELO },
  piel: { titulo: 'Piel', colores: PIELES },
  ojos: { titulo: 'Ojos', opciones: opciones({ grandes: 'Grandes', pestanas: 'Con pestañas', dormidos: 'A media asta', felices: 'Sonrientes', guino: 'Guiño' }) },
  mirada: { titulo: 'Mirada', opciones: opciones({ izquierda: 'A la izquierda', derecha: 'A la derecha', arriba: 'Hacia arriba', frente: 'De frente' }) },
  cejas: { titulo: 'Cejas', opciones: opciones({ fruncidas: 'Fruncidas', rectas: 'Rectas', arqueadas: 'Arqueadas', altas: 'Sorprendidas', una: 'Una arriba' }) },
  boca: { titulo: 'Boca', opciones: opciones({ sonrisa: 'Sonrisa', risa: 'Risa', puchero: 'Puchero', lado: 'De lado', sorpresa: 'Sorpresa', lengua: 'Lengua afuera', recta: 'Seria' }) },
  barba: { titulo: 'Barba', opciones: opciones({ sin: 'Sin barba', bigote: 'Bigote', candado: 'Candado', completa: 'Completa' }) },
  nariz: { titulo: 'Nariz', opciones: opciones({ linea: 'De línea', curva: 'Curvita', boton: 'Botón' }) },
  mejillas: { titulo: 'Mejillas', opciones: opciones({ rojas: 'Rojas', suaves: 'Suaves', sin: 'Sin rubor' }) },
  pecas: { titulo: 'Pecas', opciones: opciones({ sin: 'Sin pecas', si: 'Con pecas' }) },
  lentes: { titulo: 'Lentes', opciones: opciones({ sin: 'Sin lentes', gato: 'Ojo de gato', redondos: 'Redondos', cuadrados: 'Cuadrados', sol: 'De sol' }) },
  aretes: { titulo: 'Aretes', opciones: opciones({ sin: 'Sin aretes', cerezas: 'Cerezas', aros: 'Aros', perla: 'Perlas', rayos: 'Rayos' }) },
  adorno: { titulo: 'Accesorio', opciones: opciones({ sin: 'Ninguno', ganchos: 'Ganchos', lazo: 'Lazo', flor: 'Flor', gorro: 'Gorro', audifonos: 'Audífonos', vincha: 'Vincha', lapiz: 'Lápiz' }) },
  ropa: { titulo: 'Ropa', opciones: opciones({ camiseta: 'Camiseta', sudadera: 'Sudadera', alto: 'Cuello alto', camisa: 'Camisa', rayas: 'A rayas' }) },
  colorRopa: { titulo: 'Color de la ropa', colores: COLORES_ROPA },
  fondo: { titulo: 'Fondo', colores: FONDOS },
  extra: { titulo: 'Alrededor', opciones: opciones({ sin: 'Nada', estrellas: 'Estrellas', corazones: 'Corazones', rayos: 'Rayos', burbujas: 'Burbujas' }) },
}
/** Cómo se agrupan en el editor */
export const GRUPOS = [
  { id: 'pelo', texto: 'Pelo', claves: ['pelo', 'colorPelo', 'adorno'] },
  { id: 'cara', texto: 'Cara', claves: ['piel', 'ojos', 'mirada', 'cejas', 'nariz', 'boca', 'mejillas', 'pecas', 'barba'] },
  { id: 'estilo', texto: 'Estilo', claves: ['lentes', 'aretes', 'ropa', 'colorRopa'] },
  { id: 'fondo', texto: 'Fondo', claves: ['fondo', 'extra'] },
]

const [P1, P2, P3, P4, P5, P6, P7] = PIELES
/** Doce modelos de partida, cada uno con su humor. El orden es la identidad de cada cuenta sin foto: solo se agrega al final. */
export const MODELOS = [
  { pelo: 'colochos', colorPelo: '#0d0b12', piel: P5, mirada: 'derecha', cejas: 'rectas', nariz: 'curva', boca: 'sonrisa', lentes: 'redondos', ropa: 'sudadera', colorRopa: '#12b76a', fondo: '#ffd23f', extra: 'estrellas' },
  { pelo: 'ondas', colorPelo: '#0d0b12', piel: P2, mirada: 'izquierda', cejas: 'fruncidas', nariz: 'linea', boca: 'puchero', aretes: 'cerezas', adorno: 'ganchos', ropa: 'camiseta', colorRopa: '#ff5c8a', fondo: '#69abff', extra: 'estrellas' },
  { pelo: 'copete', colorPelo: '#4a2a1c', piel: P4, mirada: 'izquierda', cejas: 'una', nariz: 'linea', boca: 'lado', ropa: 'camisa', colorRopa: '#0054e9', fondo: '#ff8a57', extra: 'rayos' },
  { pelo: 'rizado', colorPelo: '#8b4a1f', piel: P3, mirada: 'izquierda', cejas: 'rectas', nariz: 'curva', boca: 'sonrisa', lentes: 'gato', aretes: 'cerezas', adorno: 'ganchos', ropa: 'camiseta', colorRopa: '#ff5c8a', fondo: '#69abff', extra: 'estrellas' },
  { pelo: 'mono', colorPelo: '#d8472b', piel: P1, mirada: 'arriba', cejas: 'altas', nariz: 'linea', boca: 'sorpresa', pecas: 'si', aretes: 'aros', ropa: 'rayas', colorRopa: '#8a2be2', fondo: '#5fd9e6', extra: 'burbujas' },
  { pelo: 'corto', colorPelo: '#0d0b12', piel: P6, mirada: 'derecha', cejas: 'una', nariz: 'boton', boca: 'risa', adorno: 'audifonos', ropa: 'camiseta', colorRopa: '#ffc93d', fondo: '#b38bff', extra: 'rayos' },
  { pelo: 'fleco', colorPelo: '#8a2be2', piel: P1, ojos: 'dormidos', mirada: 'derecha', cejas: 'rectas', nariz: 'linea', boca: 'recta', aretes: 'rayos', ropa: 'sudadera', colorRopa: '#1d2233', fondo: '#3fd07f', extra: 'estrellas' },
  { pelo: 'afro', colorPelo: '#0d0b12', piel: P7, ojos: 'felices', mirada: 'frente', cejas: 'arqueadas', nariz: 'boton', boca: 'risa', aretes: 'aros', adorno: 'flor', ropa: 'camiseta', colorRopa: '#ffc93d', fondo: '#ff8a57', extra: 'estrellas' },
  { pelo: 'trenzas', colorPelo: '#4a2a1c', piel: P5, mirada: 'izquierda', cejas: 'altas', nariz: 'curva', boca: 'lengua', pecas: 'si', ropa: 'rayas', colorRopa: '#ff5c8a', fondo: '#ffd23f', extra: 'corazones' },
  { pelo: 'velo', colorPelo: '#17a866', piel: P4, ojos: 'pestanas', mirada: 'derecha', cejas: 'arqueadas', nariz: 'curva', boca: 'sonrisa', ropa: 'camiseta', colorRopa: '#17a866', fondo: '#ffe9c7', extra: 'estrellas' },
  { pelo: 'rapado', colorPelo: '#0d0b12', piel: P6, mirada: 'izquierda', cejas: 'fruncidas', nariz: 'boton', boca: 'recta', barba: 'completa', aretes: 'aros', ropa: 'alto', colorRopa: '#fff4e2', fondo: '#69abff', extra: 'burbujas' },
  { pelo: 'cola', colorPelo: '#f5c451', piel: P2, ojos: 'guino', mirada: 'derecha', cejas: 'rectas', nariz: 'curva', boca: 'lado', aretes: 'cerezas', ropa: 'camisa', colorRopa: '#ff6b35', fondo: '#ff9cc2', extra: 'estrellas' },
].map((m) => ({ ojos: 'grandes', nariz: 'linea', mejillas: 'rojas', barba: 'sin', pecas: 'sin', lentes: 'sin', aretes: 'sin', adorno: 'sin', extra: 'sin', ...m }))

/** Modelo + lo que cambió la persona, descartando lo que no exista en el catálogo */
export function completar(numero, rasgos) {
  const base = { ...MODELOS[numero] ?? MODELOS[0] }
  for (const [k, v] of Object.entries(rasgos ?? {})) {
    const r = RASGOS[k]
    if (r && (r.colores?.includes(v) || r.opciones?.some((o) => o.id === v))) base[k] = v
  }
  return base
}
/** Una combinación al azar que siempre se ve bien: nada de velo con gorro ni pelo del color del fondo */
export function alAzar() {
  const toca = (L) => L[Math.floor(Math.random() * L.length)]
  const r = Object.fromEntries(Object.entries(RASGOS).map(([k, v]) => [k, v.colores ? toca(v.colores) : toca(v.opciones).id]))
  if (r.pelo === 'velo' || r.pelo === 'afro' || r.pelo === 'mono') r.adorno = toca(['sin', 'flor'])
  if (r.pelo === 'velo') r.aretes = 'sin'
  if (Math.random() < 0.65) r.barba = 'sin'
  if (Math.random() < 0.5) r.lentes = 'sin'
  return r
}
