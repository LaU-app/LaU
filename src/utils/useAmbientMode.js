import { ref } from 'vue'

// Misma clave de siempre. Tiñe las tarjetas de música y el visor de fotos con los colores de la imagen.
const isAmbientMode = ref(localStorage.getItem('ambient-mode') === 'true')

export function useAmbientMode() {
  const toggleAmbientMode = () => {
    isAmbientMode.value = !isAmbientMode.value
    localStorage.setItem('ambient-mode', String(isAmbientMode.value))
  }
  return { isAmbientMode, toggleAmbientMode }
}
