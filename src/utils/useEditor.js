/** El editor se abre con ?crear=tipo sobre la pantalla actual: se puede enlazar y "atrás" lo cierra. */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export const TIPOS = ['texto', 'foto', 'musica', 'archivo', 'encuesta']

/** Rectángulo desde el que se expande (la caja rápida) y si el texto traía el cursor puesto */
export const salidaEditor = { rect: null, cursor: null, avatar: null }

export function useEditor() {
  const route = useRoute()
  const router = useRouter()
  const tipoAbierto = computed(() => {
    const t = route.query.crear
    return t === undefined ? null : TIPOS.includes(t) ? t : 'texto'
  })

  function abrirEditor(tipo = 'texto', { desde = null, cursor = null } = {}) {
    salidaEditor.rect = desde?.getBoundingClientRect?.() ?? null
    salidaEditor.cursor = cursor
    salidaEditor.avatar = desde?.querySelector?.('[data-retrato]')?.getBoundingClientRect() ?? null
    router.push({ path: route.path, query: { ...route.query, crear: tipo } })
  }

  function cerrarEditor() {
    const { crear, ...query } = route.query
    if (crear === undefined) return
    if (window.history.state?.back) router.back()
    else router.replace({ path: route.path, query })
  }

  return { tipoAbierto, abrirEditor, cerrarEditor }
}
