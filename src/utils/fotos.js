/** Elegir una foto: cámara o galería en el teléfono, selector de archivos en la web. */
import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

export async function elegirFoto({ max = 20 * 1024 * 1024 } = {}) {
  const file = Capacitor.isNativePlatform() ? await desdeCamara() : await elegirArchivo('image/jpeg,image/png,image/webp')
  if (!file) return null
  if (!/^image\/(jpe?g|png|webp|gif)$/.test(file.type)) throw new Error('Elegí una imagen JPG, PNG o WebP.')
  if (file.size > max) throw new Error('La imagen pesa más de 20 MB. Elegí una más liviana.')
  return file
}

async function desdeCamara() {
  try {
    const foto = await Camera.getPhoto({ quality: 90, resultType: CameraResultType.Uri, source: CameraSource.Prompt, promptLabelHeader: 'Foto', promptLabelPhoto: 'Elegir de la galería', promptLabelPicture: 'Tomar foto', promptLabelCancel: 'Cancelar' })
    const blob = await (await fetch(foto.webPath)).blob()
    const formato = foto.format === 'jpg' ? 'jpeg' : foto.format || 'jpeg'
    return new File([blob], `foto-${Date.now()}.${foto.format || 'jpg'}`, { type: `image/${formato}` })
  } catch (e) {
    if (/cancel/i.test(e?.message ?? '')) return null
    throw new Error('No pudimos abrir la cámara o la galería. Revisá los permisos.')
  }
}

/** Achica la foto en el dispositivo antes de subirla: menos datos móviles y menos memoria en el servidor. Conserva el alfa. */
export async function reducirFoto(archivo, lado = 1600) {
  try {
    const img = await createImageBitmap(archivo)
    const escala = Math.min(1, lado / Math.max(img.width, img.height))
    if (escala === 1) { img.close(); return archivo }
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * escala), height: Math.round(img.height * escala) })
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    img.close()
    const conAlfa = /png|webp/.test(archivo.type)
    const blob = await new Promise((ok) => c.toBlob(ok, conAlfa ? 'image/png' : 'image/jpeg', 0.9))
    return blob ? new File([blob], archivo.name.replace(/\.\w+$/, conAlfa ? '.png' : '.jpg'), { type: blob.type }) : archivo
  } catch {
    return archivo
  }
}

export function elegirArchivo(accept) {
  return new Promise((resolver) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.hidden = true
    input.dataset.lau = 'archivo'
    document.body.append(input)
    const listo = (f) => { resolver(f); input.remove() }
    input.onchange = () => listo(input.files[0] ?? null)
    input.oncancel = () => listo(null)
    input.click()
  })
}

/** Una foto que ya trae transparencia se respeta como recorte */
export async function tieneAlfa(archivo) {
  if (!/png|webp/.test(archivo.type)) return false
  const img = await createImageBitmap(archivo)
  const c = Object.assign(document.createElement('canvas'), { width: 48, height: 48 })
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, 48, 48)
  img.close()
  const { data } = ctx.getImageData(0, 0, 48, 48)
  let vacios = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] < 24) vacios++
  return vacios > 48 * 48 * 0.08
}
