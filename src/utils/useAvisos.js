/** Aviso breve con role=status (o alert si es un error). Uno a la vez. */
import { toastController } from '@ionic/vue'

let actual = null

export async function avisar(message, { error = false, accion = null, duration = error ? 5000 : 2600 } = {}) {
  actual?.dismiss().catch(() => {})
  const toast = await toastController.create({
    message,
    duration,
    position: 'bottom',
    positionAnchor: document.querySelector('ion-tab-bar.lau-barra')?.offsetParent ? document.querySelector('ion-tab-bar.lau-barra') : undefined,
    cssClass: error ? 'error-toast' : '',
    htmlAttributes: { role: error ? 'alert' : 'status' },
    buttons: accion ? [{ text: accion.texto, handler: accion.alTocar }] : [],
  })
  actual = toast
  await toast.present()
  return toast
}
