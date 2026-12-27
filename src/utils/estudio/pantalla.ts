import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

/** Verdadero desde cierto ancho de ventana */
export function useAncho(px: number) {
  const consulta = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(`(min-width: ${px}px)`) : null
  const ancho = ref(Boolean(consulta?.matches))
  const mirar = () => { ancho.value = Boolean(consulta?.matches) }
  onMounted(() => consulta?.addEventListener?.('change', mirar))
  onBeforeUnmount(() => consulta?.removeEventListener?.('change', mirar))
  return ancho
}
/** Un toquecito en el teléfono; en la web no hace nada */
export const pulso = (fuerte = false) => { if (Capacitor.isNativePlatform()) Haptics.impact({ style: fuerte ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {}) }
