/**
 * Encuadre de un retrato. Es la única cuenta de posición: la ficha del perfil y todas las miniaturas usan esta
 * misma función, así que lo que se ajusta en el editor es lo que se ve en cualquier pantalla.
 *
 * Unidades de la ficha: un lienzo de 200 × 236. x e y son porcentajes y escala es un factor (los guarda la API en `retrato`).
 */
export const FICHA = { ancho: 200, alto: 236, marcoY: 26, marcoAlto: 208 }
const BASE = 234 // línea donde se apoya el busto
const TOPE = 16 // la cabeza no pasa de aquí

/**
 * Rectángulo de la foto dentro de la ficha.
 * @param retrato {modo, x, y, escala}  @param proporcion ancho / alto de la imagen
 */
export function posicion(retrato, proporcion = 1) {
  const { modo, x = 0, y = 0, escala = 1 } = retrato ?? {}
  const p = proporcion > 0 ? proporcion : 1
  if (modo !== 'recorte') {
    // Foto con fondo: llena el marco y se escala desde el centro
    const alto = Math.max(FICHA.marcoAlto, FICHA.ancho / p) * escala
    const ancho = alto * p
    return { x: 100 + x * 2 - ancho / 2, y: 130 + y * 2.3 - alto / 2, ancho, alto }
  }
  // Recorte: al agrandar, la cabeza queda en su lugar y el cuerpo se corta por la base; al achicar, sigue apoyado
  const altoBase = Math.min(214, FICHA.ancho / p)
  const cabeza = BASE - altoBase
  const arriba = escala >= 1 ? cabeza : BASE - altoBase * escala
  const dy = Math.max(y * 2.3, TOPE - arriba)
  const alto = altoBase * escala
  return { x: 100 + x * 2 - (alto * p) / 2, y: arriba + dy, ancho: alto * p, alto }
}

/**
 * Ventana cuadrada de la ficha que muestra la miniatura. Con recorte sigue a la cabeza y deja aire arriba;
 * con fondo es el mismo marco, completo.
 */
export function ventana(retrato, foto) {
  if (retrato?.ventana) return retrato.ventana
  if (retrato?.modo !== 'recorte') return { x: 0, y: FICHA.marcoY + 2, lado: 200 }
  // Quien agrandó su foto en la ficha tiene la cara más grande: la ventana crece igual para que entre completa
  const lado = Math.min(236, 168 + Math.max(0, (retrato.escala ?? 1) - 1) * 88)
  // Aire sobre la cabeza, sin dejar hueco debajo del busto mientras la foto alcance
  return { x: 100 - lado / 2, y: Math.max(0, Math.min(foto.y - 12, Math.max(BASE - lado, foto.y + foto.alto - lado))), lado }
}

/** Estilo en porcentajes para la <img> de la miniatura */
export function estiloMiniatura(retrato, proporcion) {
  const foto = posicion(retrato, proporcion)
  const v = ventana(retrato, foto)
  const pct = (n) => `${+((n / v.lado) * 100).toFixed(3)}%`
  return { left: pct(foto.x - v.x), top: pct(foto.y - v.y), width: pct(foto.ancho), height: pct(foto.alto) }
}
