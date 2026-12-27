<template>
  <!-- Cada cuadro es un día. Un solo alto en el recorrido del teclado: con las flechas se pasa de día en día -->
  <section class="calor" aria-labelledby="calor-titulo">
    <div class="calor__cabeza"><h2 id="calor-titulo">Tus días</h2><p role="status">{{ elegido ? `${fecha(elegido)}: ${formatStudyTime(dias[elegido] ?? 0)}` : `${conEstudio} ${conEstudio === 1 ? 'día' : 'días'} con estudio en ${columnas.length} semanas` }}</p></div>
    <div ref="rejilla" class="calor__rejilla" role="group" aria-label="Calendario de estudio" :style="{ '--n': columnas.length }" @keydown="mover">
      <div v-for="(semana, x) in columnas" :key="semana[0]" class="calor__semana">
        <small aria-hidden="true">{{ mes(semana, x) }}</small>
        <button v-for="d in semana" :key="d" type="button" :data-dia="d" :data-nivel="nivel(d)" :class="{ 'es-hoy': d === hasta }" :tabindex="d === (elegido ?? hasta) ? 0 : -1" :aria-label="`${fecha(d)}: ${formatStudyTime(dias[d] ?? 0)}`" :aria-pressed="d === elegido" :style="{ '--d': `${x * 26}ms` }" :disabled="d > hasta" @click="elegido = elegido === d ? null : d" />
      </div>
    </div>
    <div class="calor__leyenda" aria-hidden="true">Menos<i v-for="n in 5" :key="n" :data-nivel="n - 1" />Más</div>
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { formatStudyTime } from '@/utils/studyTimer'
import { nombreDia, sumarDias } from '@/utils/estudio/tareas'

const props = defineProps<{ desde: string; hasta: string; dias: Record<string, number>; meta: number; semanas?: number }>()
const elegido = ref<string | null>(null), rejilla = ref<HTMLElement | null>(null)
const columnas = computed(() => {
  const r: string[][] = []
  for (let d = props.desde; d <= props.hasta; d = sumarDias(d, 7)) r.push(Array.from({ length: 7 }, (_, i) => sumarDias(d, i)))
  return props.semanas ? r.slice(-props.semanas) : r
})
const conEstudio = computed(() => columnas.value.flat().filter((d) => props.dias[d]).length)
/** Según tu propia meta: el tono más fuerte es haberla duplicado */
const nivel = (d: string) => { const p = (props.dias[d] ?? 0) / 60 / props.meta; return !p ? 0 : p < 0.5 ? 1 : p < 1 ? 2 : p < 2 ? 3 : 4 }
const fecha = (d: string) => (d === props.hasta ? 'Hoy' : nombreDia(d))
/** El nombre del mes va en la semana donde empieza */
const mes = (semana: string[], x: number) => { const m = semana.find((d) => d.endsWith('-01')) ?? (x === 0 && Number(semana[0].slice(8)) < 18 ? semana[0] : ''); return m ? new Intl.DateTimeFormat('es-SV', { month: 'short', timeZone: 'UTC' }).format(new Date(`${m}T12:00:00Z`)).replace('.', '') : '' }
async function mover(e: KeyboardEvent) {
  const n = ({ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 } as Record<string, number>)[e.key]
  if (!n) return
  e.preventDefault()
  const d = sumarDias(elegido.value ?? props.hasta, n)
  if (d > props.hasta || d < columnas.value[0][0]) return
  elegido.value = d
  await nextTick()
  rejilla.value?.querySelector<HTMLElement>(`[data-dia="${d}"]`)?.focus()
}
</script>
<style scoped>
.calor { --c0: var(--lau-superficie-2); --c1: #b9ecca; --c2: #5fd98a; --c3: #17a95a; --c4: #0a6b38; }
.ion-palette-dark .calor { --c0: #2a3242; --c1: #1d4a34; --c2: #1f7a4a; --c3: #2dbd6b; --c4: #8df5b4; }
.calor__cabeza { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 12px; }
.calor__cabeza p { color: var(--lau-tinta-2); }
.calor__rejilla { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 4px; margin-top: 10px; }
.calor__semana { position: relative; display: grid; gap: 4px; padding-top: 22px; min-width: 0; }
.calor__semana small { position: absolute; left: 0; top: 0; font-size: 0.875rem; color: var(--lau-tinta-2); }
.calor button { width: 100%; aspect-ratio: 1; padding: 0; border: 0; border-radius: 28%; background: var(--c0); animation: prende 420ms var(--lau-asiento) var(--d) backwards; transition: transform 160ms var(--lau-asiento); }
.calor button:disabled { visibility: hidden; }
.calor button.es-hoy { box-shadow: 0 0 0 2px var(--lau-superficie), 0 0 0 4px var(--lau-tinta); }
.calor button[aria-pressed='true'] { transform: scale(1.35); outline: 3px solid var(--lau-tinta); outline-offset: -1px; z-index: 1; }
@media (hover: hover) { .calor button:hover { transform: scale(1.25); } }
.calor :is(button, i)[data-nivel='1'] { background: var(--c1); }
.calor :is(button, i)[data-nivel='2'] { background: var(--c2); }
.calor :is(button, i)[data-nivel='3'] { background: var(--c3); }
.calor :is(button, i)[data-nivel='4'] { background: var(--c4); }
@keyframes prende { from { transform: scale(0); } }
.calor__leyenda { display: flex; align-items: center; justify-content: flex-end; gap: 4px; margin-top: 10px; font-size: 0.9375rem; color: var(--lau-tinta-2); }
.calor__leyenda i { width: 14px; height: 14px; border-radius: 4px; background: var(--c0); }
.calor__leyenda i:first-of-type { margin-left: 4px; }
.calor__leyenda i:last-of-type { margin-right: 4px; }
@media (prefers-reduced-motion: reduce) { .calor button { animation: none; transition: none; } }
</style>
