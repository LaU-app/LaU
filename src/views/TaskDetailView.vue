<template>
  <ion-page class="estudio"><ion-content><main class="es-marco detalle" :class="{ 'con-pildora': study.focusActive.value }">
    <div class="detalle__tope"><button type="button" class="lau-icono" aria-label="Volver a mis tareas" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button><span class="crece" /><template v-if="task"><button type="button" class="lau-icono" aria-label="Editar tarea" :disabled="saving" @click="edit"><ion-icon :icon="createOutline" aria-hidden="true" /></button><button type="button" class="lau-icono" aria-label="Eliminar tarea" :disabled="saving" @click="remove"><ion-icon :icon="trashOutline" aria-hidden="true" /></button></template></div>
    <p v-if="loading && !task" class="detalle__espera" role="status">Abriendo tu tarea…</p>
    <p v-if="error" class="es-aviso es-aviso--error" role="alert"><span>{{ error }}</span><button @click="load">Reintentar</button></p>
    <template v-if="task">
      <header ref="ficha" class="tapa" :class="[`es-${task.priority}`, { 'es-hecha': hecha }]">
        <p>{{ hecha ? taskStatus[task.status] : `Prioridad ${taskPriority[task.priority].toLowerCase()}` }}</p>
        <h1>{{ task.title }}</h1>
        <p class="tapa__fecha" :class="{ 'es-tarde': vencida(task) }"><ion-icon :icon="calendarOutline" aria-hidden="true" />{{ task.due_date ? `${cuando(task.due_date)}, ${studyDate(task.due_date)}` : 'Sin fecha de entrega' }}</p>
        <svg class="tapa__sticker" :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker(hecha ? 'estrella' : 'libreta')" />
      </header>
      <section v-asoma class="es-caja avance">
        <div class="es-fila"><h2 class="crece">{{ hechos }} {{ task.estimated_pomodoros ? `de ${task.estimated_pomodoros}` : '' }} {{ (task.estimated_pomodoros || hechos) === 1 ? 'bloque' : 'bloques' }}</h2><span class="es-suave">{{ faltan }}</span></div>
        <TaskProgress :completed="hechos" :estimated="task.estimated_pomodoros" :active="currentlyStudying" :avance="1 - study.remaining.value / study.timer.duration" />
      </section>
      <div v-if="!hecha" class="detalle__acciones">
        <button type="button" class="lau-boton lau-boton--primario lau-boton--ancho" @click="estudiar"><ion-icon :icon="play" aria-hidden="true" />{{ currentlyStudying ? 'Volver al enfoque' : 'Enfocarme en esto' }}</button>
        <button type="button" class="lau-boton lau-boton--borde lau-boton--ancho" :disabled="saving" @click="cambiar('completed')"><ion-icon :icon="checkmark" aria-hidden="true" />Marcar como lista</button>
      </div>
      <button v-else type="button" class="es-chip" :disabled="saving" @click="cambiar(hechos ? 'in_progress' : 'pending')"><ion-icon :icon="arrowUndo" aria-hidden="true" />Volver a abrirla</button>
      <section v-if="task.description" v-asoma class="es-caja"><h2>Notas</h2><p class="detalle__notas">{{ task.description }}</p></section>
      <section v-if="task.pomodoro_sessions?.length" v-asoma class="es-caja"><h2>Tus bloques</h2><ol class="bloques-hechos"><li v-for="s in task.pomodoro_sessions.slice(0, 6)" :key="s.id"><span><TomateCiclo :lleno="s.status === 'completed'" :avance="s.status === 'completed' || s.status === 'cancelled' ? null : Math.min(0.95, s.duration_seconds / s.target_seconds)" /></span><b>{{ s.status === 'running' ? 'En curso' : s.status === 'cancelled' ? 'Cancelado' : formatStudyTime(s.duration_seconds) }}</b><small>{{ studyDate(s.started_at) }}</small></li></ol></section>
      <StudyCelebration :value="celebration" text="¡Tarea lista! Un paso más." />
    </template>
  </main></ion-content></ion-page>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, alertController, modalController } from '@ionic/vue'
import { arrowBack, arrowUndo, calendarOutline, checkmark, createOutline, play, trashOutline } from 'ionicons/icons'
import CreateTaskModal from '@/components/CreateTaskModal.vue'
import StudyCelebration from '@/components/study/StudyCelebration.vue'
import TomateCiclo from '@/components/study/TomateCiclo.vue'
import TaskProgress from '@/components/tasks/TaskProgress.vue'
import tasksService from '@/services/tasksService'
import { cerrada, cuando, vencida, type Tarea } from '@/utils/estudio/tareas'
import { animar, asoma as vAsoma } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { studyDate, taskPriority, taskStatus } from '@/utils/studyPresentation'
import { formatStudyTime } from '@/utils/studyTimer'
import { study } from '@/utils/useStudy'
import { useStudyScreen } from '@/utils/useStudyScreen'
import '@/components/study/estudio.css'

const route = useRoute(), router = useRouter()
const task = ref<(Tarea & Record<string, any>) | null>(null), loading = ref(true), saving = ref(false), error = ref(''), celebration = ref(0), ficha = ref<HTMLElement | null>(null)
const hecha = computed(() => Boolean(task.value && cerrada(task.value))), hechos = computed(() => task.value?.completed_pomodoros || 0)
const currentlyStudying = computed(() => !!task.value && study.timer.taskId === task.value.id && study.timer.phase === 'focus' && study.focusActive.value)
const faltan = computed(() => { const n = Math.max(0, (task.value?.estimated_pomodoros || 0) - hechos.value); return hecha.value || !n ? '' : `Faltan ${formatStudyTime(n * study.preferences.focus_minutes * 60)}` })
let request = 0
async function load() {
  const taskId = route.params.id, id = ++request
  if (!taskId) return
  try { const data = (await tasksService.getTaskById(taskId)).data; if (id === request && route.params.id === taskId) { task.value = data; error.value = '' } }
  catch { if (id === request) error.value = 'No pudimos abrir esta tarea. Probá de nuevo.' } finally { if (id === request) loading.value = false }
}
const volver = () => router.push('/tabs/tasks')
const estudiar = () => router.push({ path: '/tabs/study', query: { task: String(task.value!.id), tab: 'focus' } })
async function edit() {
  const modal = await modalController.create({ component: CreateTaskModal, cssClass: 'ficha-modal', componentProps: { task: task.value } })
  await modal.present()
  const { data } = await modal.onDidDismiss()
  if (data?.created) await load()
}
async function cambiar(status: string) {
  if (saving.value) return
  saving.value = true
  try {
    await tasksService.updateTask(task.value!.id, { status })
    await load()
    if (status === 'completed') { celebration.value++; animar(ficha.value, [{ transform: 'none' }, { transform: 'scale(1.03) rotate(-1deg)' }, { transform: 'none' }], { duration: 480 }) }
    study.revision.value++
  } catch { error.value = 'No pudimos guardar ese cambio. Probá de nuevo.' } finally { saving.value = false }
}
async function borrar() {
  saving.value = true
  try { await tasksService.deleteTask(task.value!.id); study.revision.value++; await router.replace('/tabs/tasks') }
  catch { error.value = 'No pudimos eliminar la tarea. Probá de nuevo.' } finally { saving.value = false }
}
async function remove() {
  const alert = await alertController.create({ header: '¿Eliminar esta tarea?', message: 'Tu tiempo de estudio se conserva.', buttons: [{ text: 'Conservar', role: 'cancel' }, { text: 'Eliminar', role: 'destructive', handler: () => { void borrar() } }] })
  await alert.present()
}
useStudyScreen(load, ['tasks', 'stats'])
</script>
<style scoped>
.detalle { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; max-width: 680px; }
.con-pildora { padding-top: calc(84px + var(--ion-safe-area-top, 0px)); }
.detalle__tope { display: flex; align-items: center; margin: -8px -8px -6px; }
.detalle__tope .crece { flex: 1; }
.detalle__espera { padding: 60px; text-align: center; color: var(--lau-tinta-2); }
.tapa { position: relative; display: grid; gap: 8px; min-height: 190px; align-content: end; padding: 22px 22px 24px; border-radius: 34px; background: #ffc94a; color: #1b1400; transition: background-color 500ms ease; }
.tapa.es-high { background: #ff8576; color: #2b0703; }
.tapa.es-low { background: #6be0a1; color: #04200f; }
.tapa.es-hecha { background: var(--lau-superficie); color: var(--lau-tinta); }
.tapa p { font-weight: 600; }
.tapa h1 { font-family: var(--lau-titular); font-weight: 800; font-size: clamp(1.75rem, 7.6vw, 2.5rem); line-height: 1.08; overflow-wrap: anywhere; text-wrap: balance; }
.tapa > :not(.tapa__sticker) { position: relative; z-index: 1; padding-right: 60px; }
.tapa__fecha { display: flex; align-items: center; gap: 8px; }
.tapa__fecha ion-icon { font-size: 1.25rem; }
.tapa__fecha.es-tarde { text-decoration: underline; text-underline-offset: 4px; }
.tapa__sticker { position: absolute; right: 10px; top: -20px; width: 112px; rotate: 10deg; overflow: visible; filter: drop-shadow(0 6px 7px rgba(11, 6, 28, 0.22)); }
.avance { display: grid; gap: 12px; }
.detalle__acciones { display: grid; gap: 10px; }
.detalle__acciones .lau-boton { min-height: 56px; font-size: 1.0625rem; }
.detalle__notas { margin-top: 8px !important; white-space: pre-line; overflow-wrap: anywhere; }
.bloques-hechos li { display: flex; align-items: center; gap: 12px; min-height: 54px; }
.bloques-hechos li + li { border-top: 1px solid var(--lau-linea); }
.bloques-hechos span { width: 30px; flex: none; }
.bloques-hechos small { margin-left: auto; font-size: 0.9375rem; color: var(--lau-tinta-2); text-align: right; }
@media (min-width: 768px) { .con-pildora { padding-top: 28px; } .detalle__acciones { grid-template-columns: 1fr 1fr; } .tapa { min-height: 230px; padding: 32px; } .tapa__sticker { right: 28px; width: 150px; } .tapa > :not(.tapa__sticker) { padding-right: 150px; } }
</style>
