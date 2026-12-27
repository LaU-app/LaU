/** Lo de hoy, compartido por Enfoque y Progreso: cuánto llevás, tu racha y cuánta gente está en enfoque ahora. */
import { computed, reactive, watch } from 'vue'
import { studyService } from '@/services/studyService'
import type { StudySummary } from '@/types/study'
import { study } from '../useStudy'

export const hoy = reactive({ resumen: null as StudySummary | null, sumado: 0, gente: null as number | null })
let pedido = 0
export async function cargarHoy() {
  const mio = ++pedido
  const resumen = await studyService.summary()
  if (mio === pedido) Object.assign(hoy, { resumen, sumado: 0 })
}
export async function cargarGente() {
  try { hoy.gente = await studyService.others() } catch { /* sin conexión no se dice nada */ }
}
/** El tiempo de hoy con el bloque que corre: sube en vivo y no retrocede mientras el bloque terminado viaja al servidor */
const enVivo = computed(() => (study.timer.phase === 'focus' && ['running', 'paused'].includes(study.timer.status) ? Math.max(0, study.timer.duration - study.remaining.value) : 0))
export const segundosHoy = computed(() => (hoy.resumen?.today_seconds ?? 0) + hoy.sumado + enVivo.value)
export const metaHoy = computed(() => Math.max(1, study.preferences.daily_goal_minutes || 50))
export const avanceMeta = computed(() => Math.min(100, (segundosHoy.value / 60 / metaHoy.value) * 100))
watch(study.summary, (s, antes) => { if (s && s.uuid !== antes?.uuid) hoy.sumado += s.seconds })
watch(study.accountId, () => Object.assign(hoy, { resumen: null, sumado: 0, gente: null }))
