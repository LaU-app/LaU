<template>
  <!-- Elegir en qué te enfocás sin salir de la pantalla: tus tareas abiertas, una nueva desde el renglón o estudio libre -->
  <div class="elegir">
    <form class="elegir__nueva" @submit.prevent="crear"><label class="solo-lector" :for="uid">Nueva tarea</label><input :id="uid" v-model="titulo" maxlength="255" autocomplete="off" enterkeyhint="done" placeholder="Anotá una tarea nueva" :disabled="creando" /><button type="submit" aria-label="Crear y elegir" :disabled="creando || !titulo.trim()"><ion-icon :icon="add" aria-hidden="true" /></button></form>
    <p v-if="error" class="elegir__error" role="alert">{{ error }}</p>
    <div class="elegir__lista" role="group" aria-label="En qué te enfocás">
      <button type="button" class="opcion" :aria-pressed="!timer.taskId" @click="elegir(null)"><span class="opcion__icono"><svg :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker('foco')" /></span><span class="crece"><b>Estudio libre</b><small>Sin tarea, solo tiempo</small></span><ion-icon v-if="!timer.taskId" :icon="checkmarkCircle" aria-hidden="true" /></button>
      <TransitionGroup name="es-lista">
        <button v-for="t in visibles" :key="t.id" type="button" class="opcion" :aria-pressed="timer.taskId === t.id" @click="elegir(t)">
          <span class="opcion__icono"><i :class="`es-${t.priority}`">{{ t.completed_pomodoros || 0 }}<template v-if="t.estimated_pomodoros">/{{ t.estimated_pomodoros }}</template></i></span>
          <span class="crece"><b class="es-corta">{{ t.title }}</b><small :class="{ 'es-tarde': vencida(t) }">{{ cuando(t.due_date) || 'Sin fecha' }}</small></span>
          <ion-icon v-if="timer.taskId === t.id" :icon="checkmarkCircle" aria-hidden="true" />
        </button>
      </TransitionGroup>
    </div>
    <p v-if="cargando && !tareas.length" class="elegir__nota" role="status">Buscando tus tareas…</p>
    <router-link class="es-enlace" to="/tabs/tasks" @click="$emit('lista')">Ver todas mis tareas<ion-icon :icon="arrowForward" aria-hidden="true" /></router-link>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add, arrowForward, checkmarkCircle } from 'ionicons/icons'
import tasksService from '@/services/tasksService'
import { crearTarea, cuando, vencida, type Tarea } from '@/utils/estudio/tareas'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { study } from '@/utils/useStudy'

const props = defineProps<{ tope?: number }>()
const emit = defineEmits(['lista'])
const { timer } = study
const uid = `et${Math.random().toString(36).slice(2, 8)}`
const tareas = ref<Tarea[]>([]), titulo = ref(''), cargando = ref(true), creando = ref(false), error = ref('')
// La elegida siempre está a la vista, aunque no entre entre las primeras
const visibles = computed(() => {
  const lista = tareas.value.slice(0, props.tope ?? 20), elegida = tareas.value.find((t) => t.id === timer.taskId)
  return elegida && !lista.includes(elegida) ? [elegida, ...lista.slice(0, -1)] : lista
})
let pedido = 0
async function cargar() {
  const mio = ++pedido
  try {
    const r = await tasksService.getTasks({ status: 'open', sortBy: 'agenda' } as never)
    if (mio === pedido) tareas.value = r.data.data
  } catch { if (mio === pedido) error.value = 'No pudimos cargar tus tareas.' } finally { cargando.value = false }
}
async function elegir(t: Tarea | null) {
  await study.selectTask(t?.id ?? null, t?.title ?? '')
  emit('lista')
}
async function crear() {
  creando.value = true
  error.value = ''
  try {
    const r = await crearTarea({ title: titulo.value.trim() })
    titulo.value = ''
    if (r.offline) error.value = 'La guardamos en este dispositivo. Vas a poder estudiarla cuando vuelva la conexión.'
    else { tareas.value.unshift(r.data); await elegir(r.data) }
  } catch { error.value = 'No pudimos guardar la tarea. Probá de nuevo.' } finally { creando.value = false }
}
onMounted(cargar)
watch(study.revision, cargar)
</script>
<style scoped>
.elegir { display: grid; gap: 10px; }
.elegir__nueva { display: flex; align-items: center; gap: 4px; padding: 4px; border: 1.5px solid var(--lau-linea-fuerte); border-radius: 999px; }
.elegir__nueva:focus-within { border-color: var(--lau-accion); box-shadow: 0 0 0 2px var(--lau-accion); }
.elegir__nueva input { flex: 1; min-width: 0; height: 44px; padding: 0 6px 0 16px; border: 0; outline: 0; background: none; font-size: 1rem; }
.elegir__nueva input::placeholder { color: var(--lau-tinta-3); opacity: 1; }
.elegir__nueva button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--lau-tinta); color: var(--lau-papel); font-size: 1.5rem; transition: transform 160ms var(--lau-asiento), opacity 160ms ease; }
.elegir__nueva button:disabled { background: var(--lau-superficie-2); color: var(--lau-tinta-3); }
.elegir__nueva button:active:not(:disabled) { transform: scale(0.88); }
.elegir__error { color: var(--lau-peligro); }
.elegir__nota { padding: 8px 4px; color: var(--lau-tinta-2); }
.elegir__lista { position: relative; display: grid; gap: 4px; }
.opcion { display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; min-height: 60px; padding: 6px 14px 6px 8px; border: 0; border-radius: 18px; background: transparent; text-align: left; transition: background-color 180ms ease; }
.opcion .crece { display: grid; flex: 1; min-width: 0; line-height: 1.3; }
.opcion b { font-weight: 650; }
.opcion small { font-size: 0.9375rem; color: var(--lau-tinta-2); }
.opcion small.es-tarde { color: var(--lau-peligro); }
.opcion > ion-icon { font-size: 1.625rem; color: var(--lau-accion); }
.opcion[aria-pressed='true'] { background: var(--lau-accion-suave); }
.opcion__icono { display: grid; place-items: center; width: 46px; height: 46px; flex: none; }
.opcion__icono svg { width: 40px; overflow: visible; }
.opcion__icono i { display: grid; place-items: center; min-width: 42px; height: 42px; padding: 0 6px; border-radius: 14px; background: var(--es-tomate); color: #2b0703; font: 800 0.9375rem var(--lau-titular); }
.opcion__icono i.es-medium { background: #ffb020; }
.opcion__icono i.es-low { background: #4fd18b; }
@media (hover: hover) { .opcion:not([aria-pressed='true']):hover { background: var(--lau-superficie-2); } }
</style>
