/** Diálogo propio: atrapa el Tab, cierra con Escape, deja inerte el resto y devuelve el foco. */
import { onBeforeUnmount } from 'vue'

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useDialogo({ alCerrar }) {
  let panel = null
  let origen = null
  let inertes = []

  function tecla(e) {
    if (document.querySelector('ion-modal.show-modal, ion-alert:not(.overlay-hidden), ion-action-sheet:not(.overlay-hidden)')) return
    if (e.key === 'Escape') {
      e.preventDefault()
      alCerrar()
      return
    }
    if (e.key !== 'Tab') return
    const items = [...panel.querySelectorAll(ENFOCABLES)].filter((el) => el.offsetParent !== null)
    if (!items.length) return
    const primero = items[0]
    const ultimo = items.at(-1)
    if (e.shiftKey && (document.activeElement === primero || !panel.contains(document.activeElement))) { e.preventDefault(); ultimo.focus() }
    else if (!e.shiftKey && (document.activeElement === ultimo || !panel.contains(document.activeElement))) { e.preventDefault(); primero.focus() }
  }

  function abrir(el, desde = document.activeElement) {
    if (panel) return
    panel = el
    origen = desde
    inertes = [...(el.closest('[data-dialogo]') ?? el).parentElement.children].filter((h) => !h.contains(el) && !h.inert)
    inertes.forEach((h) => (h.inert = true))
    document.addEventListener('keydown', tecla)
  }

  function cerrar({ devolverFoco = true } = {}) {
    if (!panel) return
    document.removeEventListener('keydown', tecla)
    inertes.forEach((h) => (h.inert = false))
    if (devolverFoco) (origen?.isConnected ? origen : null)?.focus?.({ preventScroll: true })
    panel = origen = null
    inertes = []
  }

  onBeforeUnmount(() => cerrar({ devolverFoco: false }))
  return { abrir, cerrar }
}
