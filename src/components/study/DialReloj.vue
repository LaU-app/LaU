<template>
  <!--
    El reloj. En reposo el aro es un dial: se arrastra (o con las flechas del teclado) para elegir los minutos, una vuelta es una
    hora. En marcha el mismo aro se va vaciando.
  -->
  <div class="dial" :class="{ 'es-vivo': !editable, 'es-tomado': tomado }">
    <svg ref="svg" viewBox="0 0 300 300" aria-hidden="true">
      <circle class="dial__cara" cx="150" cy="150" r="148" />
      <path v-if="editable" class="dial__marcas" :d="MARCAS" />
      <path v-if="editable" class="dial__marcas dial__marcas--cinco" :d="CINCOS" />
      <circle class="dial__pista" cx="150" cy="150" r="131" />
      <circle class="dial__arco" cx="150" cy="150" r="131" pathLength="1000" :stroke-dasharray="`${arco} 1100`" :class="{ 'es-nada': arco <= 0 }" />
      <circle v-if="editable && valor > 60" class="dial__arco dial__arco--segunda" cx="150" cy="150" r="131" pathLength="1000" :stroke-dasharray="`${((valor - 60) / 60) * 1000} 1100`" />
      <g v-if="editable" class="dial__perilla" :style="{ transform: `rotate(${valor * 6}deg)` }"><circle cx="150" cy="20" r="17" /><path d="M145 15.500v9M150 15.500v9M155 15.500v9" /></g>
      <circle v-if="editable" class="dial__agarre" cx="150" cy="150" r="131" @pointerdown="tomar" @pointermove="girar" @pointerup="soltar" @pointercancel="soltar" />
    </svg>
    <span v-if="editable" class="dial__control" role="slider" tabindex="0" aria-label="Minutos de enfoque" aria-valuemin="5" aria-valuemax="120" :aria-valuenow="valor" :aria-valuetext="`${valor} minutos`" @keydown="tecla" />
    <div class="dial__centro"><slot /></div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { pulso } from '@/utils/estudio/pantalla'

const props = defineProps<{ minutos: number; editable: boolean; avance: number }>()
const emit = defineEmits<{ (e: 'mover', minutos: number): void; (e: 'elegir', minutos: number): void }>()
const svg = ref<SVGSVGElement | null>(null)
const tomado = ref(false)
const valor = computed(() => props.minutos)
const arco = computed(() => (props.editable ? Math.min(1, props.minutos / 60) : props.avance) * 1000)
const rayas = (cada: (n: number) => boolean, r1: number, r2: number) => Array.from({ length: 60 }, (_, n) => n).filter(cada).map((n) => { const a = (n * Math.PI) / 30, [s, c] = [Math.sin(a), -Math.cos(a)]; return `M${(150 + r1 * s).toFixed(1)} ${(150 + r1 * c).toFixed(1)}L${(150 + r2 * s).toFixed(1)} ${(150 + r2 * c).toFixed(1)}` }).join('')
const MARCAS = rayas((n) => n % 5 !== 0, 115, 119), CINCOS = rayas((n) => n % 5 === 0, 110, 119)

let ultimo = 0, giro = 0, caja: DOMRect
/** Dónde está el dedo, en minutos de la vuelta */
const enMinutos = (e: PointerEvent) => ((Math.atan2(e.clientX - caja.left - caja.width / 2, -(e.clientY - caja.top - caja.height / 2)) / (2 * Math.PI)) * 60 + 60) % 60
function mover(m: number) {
  const n = Math.max(5, Math.min(120, Math.round(m / 5) * 5))
  if (n === props.minutos) return
  pulso()
  emit('mover', n)
}
function tomar(e: PointerEvent) {
  caja = svg.value!.getBoundingClientRect()
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  tomado.value = true
  ultimo = enMinutos(e)
  // La vuelta más cercana a donde ya estaba
  giro = [ultimo, ultimo + 60, ultimo + 120].reduce((a, b) => (Math.abs(b - props.minutos) < Math.abs(a - props.minutos) ? b : a))
  mover(giro)
}
function girar(e: PointerEvent) {
  if (!tomado.value) return
  const m = enMinutos(e)
  // El camino corto entre dos posiciones: pasar por las doce suma otra vuelta en vez de volver a cero
  giro = Math.max(2, Math.min(123, giro + ((m - ultimo + 90) % 60) - 30))
  ultimo = m
  mover(giro)
}
function soltar() {
  if (!tomado.value) return
  tomado.value = false
  emit('elegir', props.minutos)
}
function tecla(e: KeyboardEvent) {
  const v = props.minutos, pasos: Record<string, number> = { ArrowUp: Math.floor(v / 5) * 5 + 5, ArrowRight: Math.floor(v / 5) * 5 + 5, ArrowDown: Math.ceil(v / 5) * 5 - 5, ArrowLeft: Math.ceil(v / 5) * 5 - 5, PageUp: v + 15, PageDown: v - 15, Home: 5, End: 120 }
  if (!(e.key in pasos)) return
  e.preventDefault()
  const n = Math.max(5, Math.min(120, pasos[e.key]))
  if (n !== v) { emit('mover', n); emit('elegir', n) }
}
</script>
<style scoped>
.dial { position: relative; width: 100%; aspect-ratio: 1; }
.dial > svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 10px 18px rgba(20, 12, 40, 0.16)); }
.dial.es-vivo > svg { filter: none; }
.dial__cara { fill: var(--lau-superficie); }
.dial__marcas { stroke: var(--lau-linea-fuerte); stroke-width: 2; stroke-linecap: round; opacity: 0.5; }
.dial__marcas--cinco { stroke: var(--lau-tinta-2); stroke-width: 3; opacity: 0.8; }
.dial__pista, .dial__arco { fill: none; stroke-width: 15; }
.dial__pista { stroke: var(--es-hueco); }
.dial__arco { stroke: var(--es-aro, var(--lau-tinta)); stroke-linecap: round; transform: rotate(-90deg); transform-origin: 150px 150px; transition: stroke 400ms ease; }
.dial__arco--segunda { stroke: var(--lau-marca); }
.dial__arco.es-nada { stroke: transparent; }
.dial:not(.es-tomado, .es-vivo) .dial__arco { transition: stroke-dasharray 460ms var(--lau-desliza), stroke 400ms ease; }
.dial__perilla { transform-origin: 150px 150px; transition: transform 460ms var(--lau-desliza); }
.es-tomado .dial__perilla { transition: none; }
.dial__perilla circle { fill: var(--lau-superficie); stroke: var(--es-aro, var(--lau-tinta)); stroke-width: 5; transform-box: fill-box; transform-origin: center; transition: scale 200ms var(--lau-asiento); }
.es-tomado .dial__perilla circle { scale: 1.2; }
.dial__perilla path { fill: none; stroke: var(--lau-tinta-2); stroke-width: 2; stroke-linecap: round; }
.dial__agarre { fill: none; stroke: transparent; stroke-width: 52; pointer-events: stroke; touch-action: none; cursor: grab; }
.es-tomado .dial__agarre { cursor: grabbing; }
.dial__control { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; }
.dial__control:focus-visible { outline: 3px solid var(--lau-accion); outline-offset: 4px; }
.dial__centro { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; text-align: center; pointer-events: none; }
.dial__centro :deep(button) { pointer-events: auto; }
@media (prefers-reduced-motion: reduce) { .dial__arco, .dial__perilla, .dial:not(.es-tomado, .es-vivo) .dial__arco { transition: none; } }
</style>
