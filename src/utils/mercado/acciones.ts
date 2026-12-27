/** Lo que se repite entre pantallas del Marketplace: agregar al carrito, compartir y escribirle a quien vende. */
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import chatService from '@/services/chatService'
import { carritoALaVista, volarA } from '@/utils/escenas'
import { productUrl } from '@/utils/productLink'
import { avisar } from '@/utils/useAvisos'
import { cart } from '@/utils/useCart'
import type { Product } from '@/types/marketplace'

export async function alCarrito(p: Product, origen?: Element | null, cantidad = 1): Promise<boolean> {
  if (origen) volarA(origen, carritoALaVista())
  const entro = Boolean(await cart.add(p, cantidad))
  avisar(entro ? 'Va en tu carrito.' : 'Ya tenés en el carrito todo lo que queda.')
  return entro
}

/** En la app, la hoja del sistema; en la web, lo mismo si existe y si no, el enlace copiado */
export async function compartir(titulo: string, texto: string, url: string): Promise<void> {
  try {
    if (Capacitor.isNativePlatform() || typeof navigator.share === 'function') await Share.share({ title: titulo, text: texto, url, dialogTitle: 'Compartir' })
    else { await navigator.clipboard.writeText(url); avisar('Enlace copiado') }
  } catch (e) {
    const error = e as Error
    if (/cancel|abort/i.test(`${error?.name} ${error?.message}`)) return
    avisar('No pudimos compartir el enlace.', { error: true })
  }
}
export const compartirProducto = (p: Product) => compartir(p.name, `Mirá esto en el Marketplace de LaU: ${p.name}`, productUrl(p.id))

/** Manda el mensaje citando el producto, igual que si se escribiera desde el chat */
export async function preguntar(p: Product, mensaje: string): Promise<void> {
  await chatService.sendMessage(p.user_id, `${mensaje}\n${productUrl(p.id)}`, null, (crypto.randomUUID?.() ?? null) as unknown as null)
}
