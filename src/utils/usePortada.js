/**
 * Portada de Inicio: la conversación en la que más gente está participando y los anuncios de la U (GET /foro/portada).
 * También trae la canción más reciente de otra persona, que entra en «Para vos» junto a la primera conversación.
 */
import { computed, reactive, watch } from 'vue'
import foro from '@/services/foroService'
import bannerService from '@/services/bannerService'
import { useSesion } from './useSesion'

const ESPERA = 900 // si tarda más, el feed se muestra igual y no se corre cuando llegue
const estado = reactive({ cuenta: null, slides: [], cancion: null, marca: null, listo: false })

async function pedir() {
  try {
    const { data, cancion, meta } = await foro.portada()
    if (meta?.marca !== estado.marca) Object.assign(estado, { slides: Array.isArray(data) ? data : [], cancion: cancion ?? null, marca: meta?.marca ?? null })
  } catch {
    /* sin portada, Inicio sigue siendo el feed */
  }
  estado.listo = true
}
const vistos = new Set()
export function marcarAnuncio(slide) {
  if (slide.visto || vistos.has(slide.id)) return
  vistos.add(slide.id)
  bannerService.markAsViewed(slide.id)
}

export function usePortada({ lista, estado: feed, elementos, soloEncuestas }) {
  const sesion = useSesion()
  const compone = computed(() => sesion.autenticado && !feed.filtro && !feed.materia && !soloEncuestas.value)
  watch(() => (sesion.autenticado ? sesion.user?.id : null), (id) => {
    if (estado.cuenta === id && estado.listo) return
    Object.assign(estado, { cuenta: id, slides: [], cancion: null, marca: null, listo: !id })
    if (!id) return
    pedir()
    setTimeout(() => (estado.listo = true), ESPERA)
  }, { immediate: true })

  const slides = computed(() => (compone.value ? estado.slides : []))
  const esperando = computed(() => compone.value && !estado.listo)
  const enPortada = computed(() => slides.value.find((s) => s.clase === 'hilo')?.hilo.id)
  const vista = computed(() => {
    let L = elementos.value
    if (!compone.value) return L
    if (enPortada.value) L = L.filter((el) => el.hilo?.id !== enPortada.value)
    const c = estado.cancion
    if (!c || feed.vista !== 'para_vos' || lista.value.estado === 'cargando') return L
    L = L.filter((el) => el.hilo?.id !== c.id)
    const i = enPortada.value ? 0 : 1
    return [...L.slice(0, i), { clave: `h${c.id}`, hilo: c }, ...L.slice(i)]
  })
  return { slides, esperando, vista, refrescarPortada: pedir }
}
