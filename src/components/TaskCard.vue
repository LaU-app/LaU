<template>
  <!-- Una tarea: el círculo (o deslizar a la derecha) la completa; deslizar a la izquierda empieza a estudiarla -->
  <article class="tarea" :class="[`es-${task.priority}`, { 'es-hecha': hecha, 'es-tomada': tomada }]">
    <div class="tarea__detras" aria-hidden="true"><span class="lado-si" :class="{ 'es-listo': dx > TOPE }"><ion-icon :icon="cerradaYa ? arrowUndo : checkmark" />{{ cerradaYa ? 'Volver a abrir' : 'Lista' }}</span><span v-if="!cerradaYa" class="lado-foco" :class="{ 'es-listo': dx < -TOPE }">Enfocarme<ion-icon :icon="play" /></span></div>
    <div ref="hoja" class="tarea__hoja" @pointerdown="tomar" @pointermove="arrastrar" @pointerup="soltar" @pointercancel="cancelar" @click.capture="filtrar">
      <button type="button" class="tarea__check" role="checkbox" :aria-checked="hecha" :aria-label="`Lista: ${task.title}`" :disabled="!task.id" @click="alternar"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14" /><path d="M11.500 18.500l4.500 4.500 9-10" pathLength="1" /></svg></button>
      <component :is="task.id ? 'router-link' : 'div'" class="tarea__info" :to="task.id ? `/tabs/tasks/${task.id}` : undefined">
        <h3><span>{{ task.title }}</span></h3>
        <p><span v-if="fecha" class="tarea__fecha" :class="{ 'es-tarde': tarde }">{{ fecha }}</span><span v-if="task.priority === 'high' && !cerradaYa" class="tarea__alta">Prioridad alta</span><span v-if="(task.estimated_pomodoros ?? 0) > 1 || task.completed_pomodoros" class="tarea__bloques"><TomateCiclo lleno />{{ task.completed_pomodoros || 0 }}<template v-if="task.estimated_pomodoros">/{{ task.estimated_pomodoros }}</template><span class="solo-lector">bloques</span></span><span v-if="task.status === 'cancelled'">Cancelada</span><span v-if="!task.id">Se guarda al volver la conexión</span></p>
      </component>
      <button v-if="!cerradaYa && task.id" type="button" class="tarea__foco" :aria-label="`Enfocarme en ${task.title}`" @click="$emit('study', task)"><ion-icon :icon="play" aria-hidden="true" /></button>
    </div>
  </article>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { arrowUndo, checkmark, play } from 'ionicons/icons'
import TomateCiclo from '@/components/study/TomateCiclo.vue'
import { estallar } from '@/utils/estudio/fiesta'
import { pulso } from '@/utils/estudio/pantalla'
import { cerrada, cuando, vencida, type Tarea } from '@/utils/estudio/tareas'
import { animar, movimientoReducido } from '@/utils/movimiento'

const props = defineProps<{ task: Tarea & Record<string, any> }>()
const emit = defineEmits<{ (e: 'study', t: Tarea): void; (e: 'alternar', t: Tarea): void }>()
const TOPE = 84
const hoja = ref<HTMLElement | null>(null), dx = ref(0), tomada = ref(false), adelantada = ref<boolean | null>(null)
const cerradaYa = computed(() => cerrada(props.task)), hecha = computed(() => adelantada.value ?? cerradaYa.value)
const fecha = computed(() => (cerradaYa.value ? '' : cuando(props.task.due_date))), tarde = computed(() => vencida(props.task))
watch(() => props.task.status, () => (adelantada.value = null))
/** Primero se ve el tachado y el festejo; la fila cambia de grupo un instante después */
function alternar() {
  if (!props.task.id || adelantada.value !== null) return
  adelantada.value = !cerradaYa.value
  pulso(true)
  if (adelantada.value) estallar(hoja.value?.querySelector('.tarea__check') ?? null, { stickers: ['estrella', 'birrete', 'rayo', 'corazon'], cantidad: 14, fuerza: 0.8 })
  setTimeout(() => emit('alternar', props.task), movimientoReducido() ? 0 : 520)
}

/* ---- Deslizar ---- */
let x0 = 0, y0 = 0, id = -1, corrio = false
const mover = (x: number) => { dx.value = x; if (hoja.value) hoja.value.style.transform = x ? `translateX(${x}px)` : '' }
function tomar(e: PointerEvent) {
  if (e.button || !props.task.id || adelantada.value !== null) return
  ;[x0, y0, id, corrio] = [e.clientX, e.clientY, e.pointerId, false]
}
function arrastrar(e: PointerEvent) {
  if (e.pointerId !== id) return
  const x = e.clientX - x0
  if (!tomada.value) {
    if (Math.abs(x) < 10) return
    if (Math.abs(e.clientY - y0) > Math.abs(x)) return void (id = -1)
    tomada.value = corrio = true
    hoja.value?.setPointerCapture?.(e.pointerId)
  }
  // Pasado el punto ofrece resistencia; hacia la izquierda no hay nada en las cerradas
  const antes = Math.abs(dx.value) > TOPE, n = cerradaYa.value ? Math.max(0, x) : x, k = Math.abs(n) > TOPE ? Math.sign(n) * (TOPE + (Math.abs(n) - TOPE) * 0.45) : n
  mover(k)
  if (Math.abs(k) > TOPE !== antes) pulso()
}
function soltar(e: PointerEvent) {
  if (e.pointerId !== id) return
  const x = dx.value
  cancelar()
  if (x > TOPE) alternar()
  else if (x < -TOPE) emit('study', props.task)
}
function cancelar() {
  id = -1
  if (!tomada.value) return
  tomada.value = false
  const x = dx.value
  mover(0)
  animar(hoja.value, [{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.22, 1.18, 0.36, 1)' })
}
/** Soltar después de deslizar no debe abrir la tarea */
function filtrar(e: MouseEvent) { if (corrio) { e.preventDefault(); e.stopPropagation(); corrio = false } }
</script>
<style scoped>
.tarea { --tono: #ffb020; position: relative; border-radius: 22px; isolation: isolate; }
.tarea.es-high { --tono: #ff4d3d; }
.tarea.es-low { --tono: #2fbf75; }
.tarea__detras { position: absolute; inset: 1px; z-index: -1; display: flex; border-radius: 22px; overflow: hidden; font-weight: 700; visibility: hidden; }
.es-tomada .tarea__detras { visibility: visible; }
.tarea__detras span { display: flex; flex: 1; align-items: center; gap: 6px; padding: 0 18px; background: #bff0cf; color: #0b4a28; transition: background-color 160ms ease; }
.tarea__detras .lado-foco { justify-content: flex-end; background: #e2cffa; color: #4a118a; }
.tarea__detras .lado-si.es-listo { background: #12b76a; color: #04200f; }
.tarea__detras .lado-foco.es-listo { background: #8a2be2; color: #fff; }
.tarea__detras ion-icon { font-size: 1.5rem; transition: transform 260ms var(--lau-asiento); }
.tarea__detras .es-listo ion-icon { transform: scale(1.3); }
.tarea__hoja { display: flex; align-items: center; min-height: 72px; padding: 6px 8px 6px 6px; border-radius: 22px; background: var(--lau-superficie); box-shadow: var(--lau-sombra-1); touch-action: pan-y; user-select: none; }
.tarea__check { display: grid; place-items: center; width: 52px; height: 52px; flex: none; padding: 0; border: 0; border-radius: 50%; background: none; }
.tarea__check svg { width: 36px; overflow: visible; }
.tarea__check circle { fill: color-mix(in srgb, var(--tono) 14%, var(--lau-superficie)); stroke: var(--tono); stroke-width: 3.4; transform-origin: center; transition: fill 200ms ease, stroke 200ms ease, transform 420ms var(--lau-asiento); }
.tarea__check path { fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset 320ms var(--lau-desliza) 80ms; }
.tarea__check:active circle { transform: scale(0.82); }
.es-hecha .tarea__check circle { fill: #0e7a43; stroke: #0e7a43; transform: scale(1.08); }
.es-hecha .tarea__check path { stroke-dashoffset: 0; opacity: 1; }
.tarea__info { flex: 1; min-width: 0; padding: 8px 6px 8px 4px; border-radius: 12px; color: inherit; text-decoration: none; -webkit-user-drag: none; }
.tarea h3 { font: 650 1.0625rem/1.3 var(--lau-texto); overflow-wrap: anywhere; }
.tarea h3 span { background: linear-gradient(currentColor, currentColor) 0 56% / 0 2px no-repeat; transition: background-size 380ms var(--lau-desliza), color 300ms ease; }
.es-hecha h3 span { background-size: 100% 2px; color: var(--lau-tinta-2); }
.tarea p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.tarea p:empty { display: none; }
.tarea__fecha.es-tarde { color: var(--lau-peligro); font-weight: 650; }
.tarea__alta { color: var(--lau-encuesta-texto); font-weight: 650; }
.tarea__bloques { display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
.tarea__bloques .tomate { width: 18px; }
.tarea__foco { display: grid; place-items: center; width: 46px; height: 46px; flex: none; border: 0; border-radius: 50%; background: var(--lau-superficie-2); font-size: 1.25rem; transition: transform 160ms var(--lau-asiento), background-color 180ms ease; }
.tarea__foco:active { transform: scale(0.88); }
@media (hover: hover) { .tarea__foco:hover { background: var(--lau-marca); color: #fff; } }
@media (prefers-reduced-motion: reduce) { .tarea * { transition: none !important; } }
</style>
