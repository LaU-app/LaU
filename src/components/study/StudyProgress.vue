<template>
  <section class="progreso">
    <p v-if="loading && !summary" class="progreso__espera" role="status">Juntando tus números…</p>
    <p v-if="error" class="es-aviso es-aviso--error" role="alert"><span>{{ error }}</span><button @click="load">Reintentar</button></p>
    <template v-if="summary">
      <header class="racha" :class="{ 'es-viva': sumoHoy }">
        <div class="racha__texto">
          <h1 class="es-titular"><template v-if="summary.current_streak"><NumeroVivo :valor="racha" /> {{ summary.current_streak === 1 ? 'día' : 'días' }} de racha</template><template v-else>Encendé tu racha</template></h1>
          <p>{{ fraseRacha }}</p>
          <p v-if="summary.best_streak > summary.current_streak" class="racha__mejor">Tu mejor racha: {{ summary.best_streak }} {{ summary.best_streak === 1 ? 'día' : 'días' }}</p>
        </div>
        <button ref="llama" type="button" class="racha__llama" tabindex="-1" aria-hidden="true" @click="avivar"><LlamaRacha :viva="sumoHoy" /></button>
      </header>

      <div class="progreso__rejilla">
        <div v-asoma class="es-caja"><MetaDiaria /></div>
        <dl v-asoma class="cifras">
          <div class="es-rojo"><TomateCiclo lleno aria-hidden="true" /><dd><NumeroVivo :valor="cifra(summary.pomodoros_completed)" /></dd><dt>{{ summary.pomodoros_completed === 1 ? 'bloque completo' : 'bloques completos' }}</dt></div>
          <div class="es-azul"><svg :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker('libreta')" /><dd><NumeroVivo :valor="cifra(horas(summary.month_seconds)[0])" /></dd><dt>{{ horas(summary.month_seconds)[1] }} este mes</dt></div>
        </dl>
        <div v-asoma class="es-caja progreso__semana"><WeeklyProgress :days="summary.weekly" :meta="metaHoy" /></div>
        <div v-if="calendario" v-asoma class="es-caja progreso__calor"><CalendarioCalor :desde="calendario.from" :hasta="calendario.to" :dias="calendario.days" :meta="metaHoy" :semanas="ancho ? undefined : 14" /></div>

        <section v-if="calendario?.top.length" v-asoma class="es-caja">
          <h2>En qué se te fue el mes</h2>
          <ol class="temas">
            <li v-for="(t, i) in calendario.top" :key="t.task_id ?? 'libre'"><span class="es-corta">{{ t.title || 'Estudio libre' }}</span><b>{{ formatStudyTime(t.seconds) }}</b><span class="es-barra" :style="{ '--v': (t.seconds / calendario.top[0].seconds) * 100, '--es-tono': ['#ff6b35', '#8a2be2', '#0054e9', '#12b76a', '#e0a400'][i] }"><i /></span></li>
          </ol>
          <p v-if="usualHour" class="es-suave temas__hora">Tu mejor hora suele ser a {{ usualHour }}.</p>
        </section>

        <section v-asoma class="es-caja progreso__ultimo">
          <h2>Lo último</h2>
          <p v-if="!sessions.length" class="es-suave">Tu primer bloque va a aparecer acá.</p>
          <ol class="historial">
            <li v-for="s in sessions.slice(0, expanded ? undefined : 4)" :key="s.id">
              <component :is="s.task ? 'router-link' : 'div'" :to="s.task ? `/tabs/tasks/${s.task.id}` : undefined">
                <span class="historial__tomate"><TomateCiclo :lleno="s.status === 'completed'" :avance="s.status === 'completed' || s.status === 'cancelled' ? null : Math.min(0.95, s.duration_seconds / s.target_seconds)" /></span>
                <span class="crece"><b class="es-corta">{{ s.task?.title || s.activity || 'Estudio libre' }}</b><small>{{ studyDate(s.started_at) }}</small></span>
                <strong>{{ s.status === 'running' ? 'En curso' : s.status === 'cancelled' ? 'Cancelada' : formatStudyTime(s.duration_seconds) }}</strong>
              </component>
            </li>
          </ol>
          <p v-if="historyError" role="alert">{{ historyError }}</p>
          <button v-if="!expanded && sessions.length > 4" type="button" class="es-chip historial__mas" @click="expanded = true">Ver más</button>
          <button v-else-if="page < lastPage" type="button" class="es-chip historial__mas" :disabled="loadingMore" @click="more">{{ loadingMore ? 'Cargando…' : 'Ver más' }}</button>
        </section>
      </div>
      <router-link v-if="!sumoHoy" v-asoma class="lau-boton lau-boton--primario progreso__ir" to="/tabs/study?tab=focus">Empezar un bloque</router-link>
    </template>
  </section>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import { studyService } from '@/services/studyService'
import type { StudyCalendar, StudySession } from '@/types/study'
import { estallar } from '@/utils/estudio/fiesta'
import { cargarHoy, hoy, metaHoy } from '@/utils/estudio/hoy'
import { useAncho } from '@/utils/estudio/pantalla'
import { animar, asoma as vAsoma, saltar } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { STUDY_TIMEZONE, studyDate } from '@/utils/studyPresentation'
import { formatStudyTime } from '@/utils/studyTimer'
import { study } from '@/utils/useStudy'
import CalendarioCalor from './CalendarioCalor.vue'
import LlamaRacha from './LlamaRacha.vue'
import MetaDiaria from './MetaDiaria.vue'
import TomateCiclo from './TomateCiclo.vue'
import WeeklyProgress from './WeeklyProgress.vue'

const summary = computed(() => hoy.resumen), calendario = ref<StudyCalendar | null>(null), sessions = ref<StudySession[]>([])
const loading = ref(true), error = ref(''), loadingMore = ref(false), historyError = ref(''), page = ref(1), lastPage = ref(1), expanded = ref(false)
const ancho = useAncho(700), llama = ref<HTMLElement | null>(null)
const sumoHoy = computed(() => Boolean(summary.value && summary.value.today_seconds >= summary.value.streak_minimum_seconds))
const fraseRacha = computed(() => {
  const s = summary.value!, falta = Math.max(1, Math.ceil((s.streak_minimum_seconds - s.today_seconds) / 60))
  if (sumoHoy.value) return s.current_streak > 1 ? 'Hoy ya sumaste. Volvé mañana y sigue creciendo.' : 'Hoy ya sumaste. Mañana van dos.'
  return s.current_streak ? `Te faltan ${falta} min hoy para que no se apague.` : `Con ${falta} min hoy ya cuenta como primer día.`
})
/* Los números ruedan desde cero la primera vez que se ven */
const listos = ref(false), cifra = (n: number | string) => (listos.value ? n : 0), racha = computed(() => cifra(summary.value?.current_streak ?? 0))
const horas = (s: number): [number, string] => (s < 3600 ? [Math.floor(s / 60), 'min'] : [Math.round(s / 3600), Math.round(s / 3600) === 1 ? 'hora' : 'horas'])
const usualHour = computed(() => {
  if (sessions.value.length < 5) return null // con menos no hay costumbre que contar
  const hours = new Map<number, number>()
  for (const s of sessions.value) {
    if (!s.duration_seconds) continue
    const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: STUDY_TIMEZONE, hour: 'numeric', hourCycle: 'h23' }).format(new Date(s.started_at)))
    hours.set(h, (hours.get(h) || 0) + s.duration_seconds)
  }
  const best = [...hours].sort((a, b) => b[1] - a[1])[0]
  return best ? `${best[0] % 12 === 1 ? 'la' : 'las'} ${best[0] % 12 || 12} ${best[0] < 12 ? 'de la mañana' : best[0] < 19 ? 'de la tarde' : 'de la noche'}` : null
})
let request = 0
async function load() {
  const id = ++request
  loading.value = true
  error.value = ''
  try {
    const [, cal, history] = await Promise.all([cargarHoy(), studyService.calendar(26).catch(() => null), studyService.history()])
    if (id !== request) return
    calendario.value = cal
    sessions.value = history.data
    page.value = 1
    lastPage.value = history.last_page
    if (!listos.value) setTimeout(() => { listos.value = true; saltar(llama.value, { transform: 'translateY(60px) scale(0.3) rotate(-20deg)', opacity: 0 }) }, 60)
  } catch { if (id === request) error.value = 'No pudimos cargar tu progreso. Probá de nuevo.' } finally { if (id === request) loading.value = false }
}
async function more() {
  const generation = request
  loadingMore.value = true
  historyError.value = ''
  try {
    const history = await studyService.history(page.value + 1)
    if (generation !== request) return
    sessions.value.push(...history.data)
    page.value = history.current_page
    lastPage.value = history.last_page
  } catch { historyError.value = 'No pudimos cargar más sesiones.' } finally { loadingMore.value = false }
}
function avivar() {
  animar(llama.value, [{ transform: 'none' }, { transform: 'scale(1.18, 0.82)' }, { transform: 'scale(0.86, 1.22) translateY(-10px)' }, { transform: 'scale(1.06, 0.95)' }, { transform: 'none' }], { duration: 700 })
  if (sumoHoy.value) estallar(llama.value, { stickers: ['rayo', 'estrella', 'sol'], cantidad: 14 })
}
onMounted(load)
watch(study.revision, load)
onBeforeUnmount(() => { request++ })
</script>
<style scoped>
.progreso { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.progreso__espera { padding: 72px 16px; text-align: center; color: var(--lau-tinta-2); }
.racha { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 8px; margin: calc(-16px - var(--ion-safe-area-top, 0px)) -16px 0; padding: calc(30px + var(--ion-safe-area-top, 0px)) 20px 26px; border-radius: 0 0 34px 34px; background: #cfd6e4; color: #172033; transition: background-color 600ms ease; }
.racha.es-viva { background: #ffb37a; }
.ion-palette-dark .racha { background: #2b3446; color: #fff; }
.ion-palette-dark .racha.es-viva { background: #6d2c12; }
.racha h1 { margin-bottom: 8px; font-size: clamp(2.125rem, 10vw, 3.5rem); }
.racha p { font-size: 1.0625rem; font-weight: 500; }
.racha__mejor { margin-top: 4px !important; }
.racha__llama { width: 112px; margin: 0 0 -46px; padding: 0; border: 0; background: none; filter: drop-shadow(0 8px 10px rgba(43, 10, 2, 0.25)); transform-origin: 50% 100%; }
.progreso__rejilla { display: grid; gap: 14px; }
.cifras { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 0; }
.cifras > div { position: relative; display: grid; align-content: end; min-height: 128px; padding: 16px 18px; border-radius: var(--lau-r-3); overflow: hidden; }
.cifras :is(svg, .tomate) { position: absolute; right: -10px; top: -8px; width: 84px; rotate: 12deg; overflow: visible; }
.cifras dd { margin: 0; font-family: var(--lau-marquesina); font-size: 2.75rem; line-height: 1; }
.cifras dt { font-weight: 600; line-height: 1.2; }
.cifras .es-rojo { background: #ffd9d3; color: #4a0d05; }
.cifras .es-azul { background: #d5e4ff; color: #06225c; }
.ion-palette-dark .cifras .es-rojo { background: #4b1b16; color: #ffd9d3; }
.ion-palette-dark .cifras .es-azul { background: #152d5c; color: #d5e4ff; }
.temas { display: grid; gap: 14px; margin-top: 14px; }
.temas li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; }
.temas .es-barra { grid-column: 1 / -1; }
.temas__hora { margin-top: 14px; }
.historial { margin: 8px 0 0; }
.historial li > * { display: flex; align-items: center; gap: 12px; min-height: 62px; color: inherit; text-decoration: none; }
.historial li + li { border-top: 1px solid var(--lau-linea); }
.historial .crece { display: grid; flex: 1; min-width: 0; line-height: 1.3; }
.historial small { font-size: 0.9375rem; color: var(--lau-tinta-2); }
.historial strong { font-family: var(--lau-titular); white-space: nowrap; }
.historial b { font-weight: 650; }
.historial__tomate { width: 34px; flex: none; }
.historial__mas { width: 100%; margin-top: 8px; }
.progreso__ir { justify-self: center; min-height: 56px; padding-inline: 32px; font-size: 1.0625rem; }
@media (min-width: 768px) { .racha { margin: 0; padding: 34px 34px 30px; border-radius: 38px; } .racha__llama { width: 168px; margin: -50px 12px -52px 0; } }
@media (min-width: 900px) { .progreso, .progreso__rejilla { gap: 20px; } .progreso__rejilla { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; } .progreso__semana { align-self: stretch; display: grid; } .progreso__calor { grid-column: 1 / -1; grid-row: 3; } .progreso__ultimo { grid-column: 1 / -1; } .progreso__ultimo .historial { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px; } .historial li:nth-child(2) { border-top: 0; } .historial__mas { width: auto; display: flex; margin-inline: auto; } .progreso__rejilla > :first-child { align-self: stretch; display: grid; align-items: center; } .cifras { gap: 20px; grid-row: 1 / span 1; grid-column: 2; align-self: stretch; } }
@media (prefers-reduced-motion: reduce) { .racha { transition: none; } }
</style>
