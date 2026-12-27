import { ref } from 'vue'

// Mismo ajuste y misma clave de siempre: quien lo tenía encendido lo conserva
const isGlassMode = ref(localStorage.getItem('lau_glass_mode') === 'true')

/** backdrop-filter con un filtro SVG solo se dibuja en Chromium; Safari y Firefox lo ignoran */
export const refracta = typeof CSS !== 'undefined' && /Chrom(e|ium)\/\d+/.test(navigator.userAgent) && Boolean(CSS.supports?.('backdrop-filter', 'url(#a) blur(1px)'))

export function useGlassMode() {
  const toggleGlassMode = () => {
    isGlassMode.value = !isGlassMode.value
    localStorage.setItem('lau_glass_mode', String(isGlassMode.value))
  }
  return { isGlassMode, toggleGlassMode }
}
