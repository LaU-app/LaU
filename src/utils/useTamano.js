/** Tamaños de la app: móvil (<768), compacto (768–1099) y amplio (1100+). Un solo listener por consulta. */
import { computed, ref } from 'vue'

const observar = (consulta) => {
  const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(consulta) : null
  const valor = ref(Boolean(mq?.matches))
  mq?.addEventListener?.('change', (e) => (valor.value = e.matches))
  return valor
}
const desde768 = observar('(min-width: 768px)')
const desde1100 = observar('(min-width: 1100px)')
const desde1300 = observar('(min-width: 1300px)')

export const useTamano = () => ({
  esMovil: computed(() => !desde768.value),
  esCompacto: computed(() => desde768.value && !desde1100.value),
  esAmplio: desde1100,
  cabeContexto: desde1300,
})
