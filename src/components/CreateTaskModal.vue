<template>
  <ion-page class="estudio"><ion-content>
    <form class="ficha" @submit.prevent="save">
      <div class="ficha__cabeza"><button type="button" class="lau-icono" aria-label="Cerrar formulario" @click="close"><ion-icon :icon="closeOutline" aria-hidden="true" /></button><h1 class="es-titular">{{ editMode ? 'Editar tarea' : 'Nueva tarea' }}</h1></div>

      <label class="ficha__titulo"><span class="solo-lector">Título de la tarea</span><textarea ref="titulo" v-model="form.title" required maxlength="255" rows="1" placeholder="¿Qué tenés que hacer?" :disabled="saving" @keydown.enter.prevent="save" @input="ajustar" /></label>

      <fieldset class="ficha__bloque"><legend>¿Para cuándo?</legend>
        <div class="ficha__chips"><button v-for="o in fechas" :key="o.texto" type="button" class="es-chip" :aria-pressed="diaForm === o.dia" :disabled="saving" @click="ponerDia(o.dia)">{{ o.texto }}</button><button type="button" class="es-chip" :aria-pressed="Boolean(diaForm) && !fechas.some((o) => o.dia === diaForm)" :disabled="saving" @click="dateOpen = true"><ion-icon :icon="calendarOutline" aria-hidden="true" />{{ form.due_date ? studyDate(form.due_date) : 'Elegir día y hora' }}</button></div>
      </fieldset>

      <!-- ion-datetime solo se monta con el modal ya presentado: si carga oculto, su grilla de días queda invisible -->
      <ion-modal class="ficha-fecha" :is-open="dateOpen" @did-present="datePresented = true" @did-dismiss="dateOpen = false; datePresented = false">
        <ion-content>
          <ion-datetime v-if="datePresented" :value="calendarValue(form.due_date || new Date().toISOString())" presentation="date-time" locale="es-SV" hour-cycle="h12" :first-day-of-week="1" size="cover" :show-default-buttons="true" done-text="Confirmar" cancel-text="Cancelar" @ion-change="chooseDate" @ion-cancel="dateOpen = false"><span slot="time-label">Hora</span></ion-datetime>
        </ion-content>
      </ion-modal>

      <fieldset class="ficha__bloque"><legend>Prioridad</legend>
        <div class="ficha__prioridad"><label v-for="p in ['low', 'medium', 'high']" :key="p" :class="`es-${p}`"><input v-model="form.priority" type="radio" name="priority" :value="p" :disabled="saving" /><span>{{ taskPriority[p] }}</span></label></div>
      </fieldset>

      <fieldset class="ficha__bloque"><legend>¿Cuántos bloques te va a llevar?</legend>
        <div class="es-pasos">
          <button type="button" aria-label="Quitar un bloque" :disabled="saving || form.estimated_pomodoros <= 1" @click="form.estimated_pomodoros--"><ion-icon :icon="remove" aria-hidden="true" /></button>
          <output aria-live="polite">{{ form.estimated_pomodoros }}<small>{{ formatStudyTime(form.estimated_pomodoros * study.preferences.focus_minutes * 60) }} de enfoque</small></output>
          <button type="button" aria-label="Agregar un bloque" :disabled="saving || form.estimated_pomodoros >= 100" @click="form.estimated_pomodoros++"><ion-icon :icon="add" aria-hidden="true" /></button>
        </div>
        <TransitionGroup tag="div" name="tomate" class="ficha__tomates" aria-hidden="true"><TomateCiclo v-for="n in Math.min(form.estimated_pomodoros, 10)" :key="n" lleno /></TransitionGroup>
      </fieldset>

      <label class="ficha__bloque ficha__notas"><span>Notas</span><textarea v-model="form.description" rows="3" maxlength="10000" placeholder="Enlaces, páginas, lo que pidió la o el docente…" :disabled="saving" /></label>

      <p v-if="error" class="ficha__error" role="alert">{{ error }}</p>
      <button class="lau-boton lau-boton--primario lau-boton--ancho ficha__guardar" type="submit" :disabled="saving || !form.title.trim()">{{ saving ? 'Guardando…' : editMode ? 'Guardar cambios' : 'Crear tarea' }}</button>
    </form>
  </ion-content></ion-page>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { IonContent, IonDatetime, IonIcon, IonModal, IonPage, modalController } from '@ionic/vue'
import { add, calendarOutline, closeOutline, remove } from 'ionicons/icons'
import TomateCiclo from '@/components/study/TomateCiclo.vue'
import tasksService from '@/services/tasksService'
import { crearTarea, diaDe, finDelDia, sumarDias, type Tarea } from '@/utils/estudio/tareas'
import { calendarValue, studyDate, taskPriority } from '@/utils/studyPresentation'
import { formatStudyTime } from '@/utils/studyTimer'
import { study } from '@/utils/useStudy'
import '@/components/study/estudio.css'

/** task: editar una que existe. inicial: lo que ya se escribió en el renglón rápido */
const props = withDefaults(defineProps<{ task?: Tarea | null; inicial?: Partial<Tarea> | null }>(), { task: null, inicial: null })
const editMode = Boolean(props.task), base = props.task ?? props.inicial ?? {}
const saving = ref(false), error = ref(''), dateOpen = ref(false), datePresented = ref(false), titulo = ref<HTMLTextAreaElement | null>(null)
const form = reactive({ title: base.title || '', description: base.description || '', priority: base.priority || 'medium', due_date: base.due_date || null as string | null, estimated_pomodoros: base.estimated_pomodoros || 1 })
const hoy = diaDe(), fechas = [{ texto: 'Sin fecha', dia: null as string | null }, { texto: 'Hoy', dia: hoy }, { texto: 'Mañana', dia: sumarDias(hoy, 1) }]
const diaForm = computed(() => (form.due_date ? diaDe(form.due_date) : null))
const ponerDia = (dia: string | null) => { form.due_date = dia ? finDelDia(dia) : null }
/** El título crece con lo que se escribe */
function ajustar() { const el = titulo.value; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` } }
onMounted(() => { setTimeout(ajustar, 60); if (!editMode) setTimeout(() => titulo.value?.focus(), 420) })
const close = () => { if (!saving.value) void modalController.dismiss() }
function chooseDate(event: CustomEvent) {
  const value = event.detail.value
  if (typeof value !== 'string') return
  form.due_date = new Date(`${value.slice(0, 16)}:00-06:00`).toISOString()
  dateOpen.value = false
}
async function save() {
  if (saving.value || !form.title.trim()) return
  saving.value = true
  error.value = ''
  try {
    const payload = { ...form, title: form.title.trim(), description: form.description.trim() || null, due_date: form.due_date ? new Date(form.due_date).toISOString() : null }
    const result = editMode ? await (tasksService.updateTask(props.task!.id, payload) as unknown as Promise<{ data: Tarea; offline?: boolean }>) : await crearTarea(payload)
    study.revision.value++
    await modalController.dismiss({ created: true, offline: result.offline, task: result.data })
  } catch { error.value = 'No pudimos guardar la tarea. Revisá los campos y probá de nuevo.' } finally { saving.value = false }
}
</script>
<style scoped>
.ficha { display: grid; gap: 20px; max-width: 600px; margin: 0 auto; padding: calc(10px + var(--ion-safe-area-top, 0px)) 18px calc(28px + env(safe-area-inset-bottom)); }
.ficha * { box-sizing: border-box; }
.ficha__cabeza { display: flex; align-items: center; gap: 4px; margin-left: -10px; }
.ficha__cabeza h1 { font-size: 1.625rem; }
.ficha textarea { display: block; width: 100%; border: 0; outline: 0; background: none; resize: none; }
.ficha textarea::placeholder { color: var(--lau-tinta-3); opacity: 1; }
.ficha__titulo textarea { padding: 4px 0 10px; border-bottom: 3px solid var(--lau-linea-fuerte); border-radius: 0; font: 700 1.625rem/1.2 var(--lau-titular); overflow: hidden; transition: border-color 180ms ease; }
.ficha__titulo textarea:focus { border-color: var(--lau-accion); }
.ficha__bloque { display: grid; gap: 10px; min-width: 0; margin: 0; padding: 0; border: 0; }
.ficha :is(legend, .ficha__notas > span) { padding: 0; margin-bottom: 10px; font-family: var(--lau-titular); font-weight: 700; font-size: 1.0625rem; }
.ficha__notas > span { margin: 0; }
.ficha__chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ficha__prioridad { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.ficha__prioridad label { position: relative; display: block; }
.ficha__prioridad input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.ficha__prioridad span { display: grid; place-items: center; min-height: 52px; border-radius: 18px; background: var(--lau-superficie); font-weight: 650; box-shadow: inset 0 0 0 1.5px var(--lau-linea-fuerte); transition: background-color 180ms ease, transform 300ms var(--lau-asiento); }
.ficha__prioridad :checked + span { transform: scale(1.04); box-shadow: none; color: #1b1400; }
.es-low :checked + span { background: #6be0a1; }
.es-medium :checked + span { background: #ffc94a; }
.es-high :checked + span { background: #ff8576; }
.ficha__prioridad :focus-visible + span { outline: 3px solid var(--lau-accion); outline-offset: 2px; }
.ficha__tomates { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; min-height: 34px; }
.ficha__tomates .tomate { width: 32px; }
.tomate-enter-active { transition: transform 460ms var(--lau-asiento); }
.tomate-leave-active { transition: transform 160ms ease; }
.tomate-enter-from, .tomate-leave-to { transform: scale(0) rotate(-60deg); }
.ficha__notas textarea { min-height: 96px; padding: 12px 14px; border-radius: 18px; background: var(--lau-superficie); box-shadow: inset 0 0 0 1.5px var(--lau-linea-fuerte); }
.ficha__notas textarea:focus { box-shadow: inset 0 0 0 2.5px var(--lau-accion); }
.ficha__error { color: var(--lau-peligro); }
.ficha__guardar { min-height: 56px; font-size: 1.125rem; }
@media (prefers-reduced-motion: reduce) { .tomate-enter-active, .tomate-leave-active { transition: none; } }
</style>
<style>
@media (min-width: 768px) { ion-modal.ficha-modal { --width: 600px; --height: min(760px, calc(100vh - 48px)); --border-radius: 32px; } }
ion-modal.ficha-fecha { --width: min(380px, calc(100vw - 32px)); --height: min(560px, calc(100vh - 48px)); --border-radius: 28px; --backdrop-opacity: 0.45; }
ion-modal.ficha-fecha ion-content { --background: var(--lau-superficie); }
ion-modal.ficha-fecha ion-datetime { min-height: 100%; --background: var(--lau-superficie); }
</style>
