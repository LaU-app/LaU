/**
 * Quita el fondo de una foto en el propio dispositivo (MediaPipe Selfie Segmenter, Apache 2.0).
 * Todo se carga bajo demanda desde la app. Si el WebView no puede, quien llama usa la foto en marco.
 */
const BASE = `${import.meta.env.BASE_URL === './' ? '/' : import.meta.env.BASE_URL}recorte/`
const LADO = 960
let motor = null

export const puedeRecortar = () => typeof WebAssembly === 'object' && typeof createImageBitmap === 'function'

async function preparar() {
  const { ImageSegmenter } = await import('@mediapipe/tasks-vision')
  return ImageSegmenter.createFromOptions(
    { wasmLoaderPath: `${BASE}vision_wasm_internal.js`, wasmBinaryPath: `${BASE}vision_wasm_internal.wasm` },
    { baseOptions: { modelAssetPath: `${BASE}selfie_segmenter.tflite`, delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true },
  )
}

/** Convierte la confianza en alfa con un borde suave y devuelve la caja que ocupa la persona. */
export function mascaraAAlfa(confianza, ancho, alto, pixeles) {
  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1, dentro = 0
  for (let i = 0; i < confianza.length; i++) {
    const t = Math.min(1, Math.max(0, (confianza[i] - 0.35) / 0.4))
    const alfa = t * t * (3 - 2 * t)
    pixeles[i * 4 + 3] = Math.round(alfa * 255)
    if (alfa > 0.5) {
      const x = i % ancho, y = (i / ancho) | 0
      dentro++
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  const cubre = dentro / confianza.length
  return { hayPersona: cubre > 0.05 && cubre < 0.97, caja: { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 } }
}

export async function quitarFondo(archivo) {
  if (!puedeRecortar()) throw new Error('Este dispositivo no puede recortar el fondo.')
  const imagen = await createImageBitmap(archivo)
  const escala = Math.min(1, LADO / Math.max(imagen.width, imagen.height))
  const ancho = Math.round(imagen.width * escala)
  const alto = Math.round(imagen.height * escala)
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto })
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(imagen, 0, 0, ancho, alto)
  imagen.close()

  motor ??= preparar()
  let segmentador
  try {
    segmentador = await motor
  } catch (e) {
    motor = null
    throw new Error('No pudimos cargar el recorte. Revisá tu conexión y probá de nuevo.', { cause: e })
  }
  const datos = ctx.getImageData(0, 0, ancho, alto)
  const resultado = segmentador.segment(lienzo)
  const mascara = resultado.confidenceMasks[0]
  const { hayPersona, caja } = mascaraAAlfa(mascara.getAsFloat32Array(), mascara.width, mascara.height, datos.data)
  resultado.close()
  if (!hayPersona) throw new Error('No encontramos a una persona en la foto. Podés usarla en marco.')
  ctx.putImageData(datos, 0, 0)

  const salida = Object.assign(document.createElement('canvas'), { width: caja.ancho, height: caja.alto })
  salida.getContext('2d').drawImage(lienzo, caja.x, caja.y, caja.ancho, caja.alto, 0, 0, caja.ancho, caja.alto)
  const blob = await new Promise((ok) => salida.toBlob(ok, 'image/png'))
  return new File([blob], 'recorte.png', { type: 'image/png' })
}
