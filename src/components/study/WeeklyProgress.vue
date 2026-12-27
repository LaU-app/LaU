<template>
  <section class="semana">
    <div class="semana__cabeza"><h2>Esta semana</h2><p role="status">{{ nombre }}: <b>{{ formatStudyTime(elegidoDia?.seconds || 0) }}</b></p></div>
    <div class="semana__barras" role="group" aria-label="Tiempo de estudio por día">
      <button v-for="(day, i) in days" :key="day.date" type="button" :class="{ 'es-hoy': day.date === hoy, 'es-futuro': day.date > hoy }" :aria-pressed="elegido === day.date" @click="elegido = day.date">
        <span class="semana__caja"><i v-if="day.seconds" :class="{ 'es-meta': day.seconds >= meta * 60 }" :style="{ height: `${Math.max(9, (day.seconds / maximo) * 100)}%`, animationDelay: `${i * 55}ms` }" /><i v-else class="es-cero" /></span>
        <span><span aria-hidden="true">{{ LARGOS[i].slice(0, 2) }}</span><span class="solo-lector">{{ LARGOS[i] }}: {{ formatStudyTime(day.seconds) }}</span></span>
      </button>
      <span class="semana__meta" :style="{ bottom: `calc(30px + (100% - 30px) * ${(meta * 60) / maximo})` }" aria-hidden="true"><small>meta</small></span>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatStudyTime } from '@/utils/studyTimer'
import { diaDe, nombreDia } from '@/utils/estudio/tareas'
const props = defineProps<{ days: { date: string; seconds: number }[]; meta: number }>()
const LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const hoy = diaDe(), elegido = ref(hoy)
const maximo = computed(() => Math.max(props.meta * 60 * 1.12, ...props.days.map((d) => d.seconds)))
const elegidoDia = computed(() => props.days.find((d) => d.date === elegido.value))
const nombre = computed(() => (elegido.value === hoy ? 'Hoy' : nombreDia(elegido.value)))
</script>
<style scoped>
.semana { display: grid; grid-template-rows: auto minmax(208px, 1fr); }
.semana__cabeza { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 12px; }
.semana__cabeza p { color: var(--lau-tinta-2); }
.semana__cabeza b { color: var(--lau-tinta); }
.semana__barras { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; min-height: 208px; margin-top: 14px; }
.semana__barras button { display: grid; grid-template-rows: minmax(0, 1fr) 30px; padding: 0; border: 0; border-radius: 12px; background: none; color: var(--lau-tinta-2); font-weight: 600; }
.semana__caja { display: flex; align-items: flex-end; justify-content: center; min-height: 0; }
.semana__caja i { width: min(100%, 44px); border-radius: 12px; background: color-mix(in srgb, #0054e9 46%, var(--lau-superficie)); transform-origin: 50% 100%; animation: crece 620ms var(--lau-asiento) backwards; transition: background-color 200ms ease; }
.semana__caja i.es-meta { background: #0054e9; }
.ion-palette-dark .semana__caja i.es-meta { background: #4d8dff; }
.semana__caja i.es-cero { height: 8px; background: var(--es-hueco); }
.es-futuro .es-cero { opacity: 0.5; }
.semana__barras button > span:last-child { display: grid; place-items: center; }
.semana__barras [aria-pressed='true'] > span:last-child { width: 36px; height: 28px; margin: 2px auto 0; border-radius: 28px; background: var(--lau-tinta); color: var(--lau-superficie); }
.semana__meta { position: absolute; left: 0; right: 0; height: 0; border-top: 2px dashed color-mix(in srgb, var(--lau-linea-fuerte) 70%, transparent); pointer-events: none; }
.semana__meta small { position: absolute; right: 0; bottom: 2px; font-size: 0.875rem; color: var(--lau-tinta-2); }
@keyframes crece { from { transform: scaleY(0); } }
@media (prefers-reduced-motion: reduce) { .semana__caja i { animation: none; } }
</style>
