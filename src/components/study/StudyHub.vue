<template>
  <main ref="shell" class="es-marco">
    <p v-if="error" class="es-aviso es-aviso--error" role="alert"><span>{{ error }}</span><button :disabled="busy" @click="study.retry()">Reintentar</button><button v-if="timer.pending" :disabled="busy" @click="confirmDiscard">Descartar bloque pendiente</button></p>
    <p v-else-if="timer.pending && !busy" class="es-aviso" role="status"><span>Hay un bloque pendiente de sincronizar.</span><button @click="study.retry()">Reintentar</button><button @click="confirmDiscard">Descartar</button></p>
    <p v-else-if="notice && timer.status !== 'recovery' && !settings" class="es-aviso" role="status"><span>{{ notice }}</span><button class="es-cerrar" aria-label="Cerrar aviso" @click="notice = ''">×</button></p>
    <StudySettings v-if="settings && ready" @close="settings = false" />
    <p v-if="!ready" class="es-espera" role="status">Preparando tu espacio…</p>
    <Transition v-else name="es-cambio" mode="out-in">
      <StudyFocus v-if="selected === 'focus'" :key="'focus-' + accountId" @settings="settings = true" />
      <StudyProgress v-else-if="selected === 'progress'" :key="'progress-' + accountId" />
      <StudyRanking v-else :key="'ranking-' + accountId" />
    </Transition>
  </main>
</template>
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { onIonViewDidLeave, onIonViewWillEnter, alertController } from '@ionic/vue'
import { apagarSiNoHaySesion } from '@/utils/estudio/ambiente'
import { study } from '@/utils/useStudy'
import { useStudyScreen } from '@/utils/useStudyScreen'
import tasksService from '@/services/tasksService'
import StudyFocus from './StudyFocus.vue'
import StudyProgress from './StudyProgress.vue'
import StudyRanking from './StudyRanking.vue'
import StudySettings from './StudySettings.vue'
import './estudio.css'
const route = useRoute(), router = useRouter()
const { timer, ready, busy, error, notice, accountId } = study
const TABS = ['focus', 'progress', 'ranking']
const leer = () => (TABS.includes(String(route.query.tab)) ? String(route.query.tab) : 'focus')
const selected = ref(leer())
const settings = ref(false)
const shell = ref<HTMLElement | null>(null)
async function confirmDiscard() {
  const alert = await alertController.create({
    header: '¿Descartar el bloque pendiente?',
    message: 'Vamos a cerrar la sesión en el servidor. Si el tiempo todavía no se guardó, no se puede recuperar.',
    buttons: [
      { text: 'Conservar', role: 'cancel' },
      { text: 'Descartar', role: 'destructive', handler: () => { void study.discardPending() } },
    ],
  })
  await alert.present()
}
watch(selected, tab => { notice.value = ''; if (tab !== 'focus') apagarSiNoHaySesion(); void shell.value?.closest('ion-content')?.scrollToTop(0); void router.replace({ path: '/tabs/study', query: { ...route.query, tab } }) })
// Sin ?tab (o con uno inválido) la ruta significa Enfoque, igual que en el menú inferior
watch(() => route.query.tab, () => { if (route.path === '/tabs/study') selected.value = leer() })
async function selectRouteTask() {
  if (route.path !== '/tabs/study') return
  const taskQuery = route.query.task, freeQuery = route.query.free
  await study.initialize()
  const id = Number(taskQuery)
  if (id > 0) {
    try { const result = await tasksService.getTaskById(id); if (route.path === '/tabs/study' && route.query.task === taskQuery) await study.selectTask(id, result.data.title) }
    catch { notice.value = 'No pudimos abrir esa tarea. Podés elegir otra acá mismo.' }
  } else if (freeQuery === '1') await study.selectTask(null, '')
  else return
  // Ya se eligió: volver a esta pantalla o recargarla no debe pisar lo que elijas después
  if (route.path === '/tabs/study') { const query = { ...route.query }; delete query.task; delete query.free; void router.replace({ path: '/tabs/study', query }) }
}
onMounted(selectRouteTask)
onIonViewWillEnter(selectRouteTask)
onIonViewDidLeave(apagarSiNoHaySesion)
watch(() => [route.query.task, route.query.free], () => { if (route.path === '/tabs/study') void selectRouteTask() })
useStudyScreen(() => study.refreshRemote(['timer', 'preferences']), ['timer', 'tasks', 'stats', 'ranking', 'preferences'], false)
</script>
<style scoped>
.es-espera { padding: 72px 16px !important; text-align: center; color: var(--lau-tinta-2); }
</style>
