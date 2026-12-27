import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
import { avisar } from './useAvisos'
import { encabezado } from './formato'

/** En la app se comparte el dominio público; en la web, el sitio donde está la persona. */
export const enlaceDe = (ruta) => `${Capacitor.isNativePlatform() ? 'https://lauapp.es' : window.location.origin}${ruta}`

export async function compartirEnlace({ ruta, texto, dialogo = 'Compartir' }) {
  const url = enlaceDe(ruta)
  try {
    if (Capacitor.isNativePlatform() || navigator.share) await Share.share({ title: 'LaU', text: texto, url, dialogTitle: dialogo })
    else {
      await navigator.clipboard.writeText(url)
      avisar('Enlace copiado')
    }
  } catch (error) {
    if (/cancel|abort/i.test(`${error?.name} ${error?.message}`)) return
    avisar('No pudimos compartir el enlace.', { error: true })
  }
}
export function compartirHilo(post) {
  const { titulo, extracto } = encabezado(post)
  return compartirEnlace({ ruta: `/tabs/post/${post.id}`, texto: titulo || extracto.slice(0, 80), dialogo: 'Compartir hilo' })
}
