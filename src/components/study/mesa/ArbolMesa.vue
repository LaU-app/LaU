<template>
  <!-- El maquilishuat bajo el que estudian: cada cuatro minutos sumados entre todos abre una flor -->
  <svg class="arbol" viewBox="0 0 400 232" role="img" :aria-label="`El maquilishuat de la mesa: ${flores} ${flores === 1 ? 'flor' : 'flores'}`">
    <defs><g id="maquilishuat-flor"><path d="M0-1C-4-3-8-5-7-9-6-12-1-11 0-7 1-11 6-12 7-9 8-5 4-3 0-1z" /><path d="M0-1C-4-3-8-5-7-9-6-12-1-11 0-7 1-11 6-12 7-9 8-5 4-3 0-1z" transform="rotate(120)" /><path d="M0-1C-4-3-8-5-7-9-6-12-1-11 0-7 1-11 6-12 7-9 8-5 4-3 0-1z" transform="rotate(240)" /><circle r="2.300" fill="#ffe27a" /></g></defs>
    <g class="arbol__copa"><ellipse v-for="([x, y, a, b], i) in COPA" :key="i" :cx="x" :cy="y" :rx="a * 1.16" :ry="b * 1.28" /></g>
    <path class="arbol__tronco" :d="RAMAS" />
    <g class="arbol__copa es-delante"><ellipse v-for="([x, y, a, b], i) in COPA" :key="i" :cx="x + 5" :cy="y - 7" :rx="a * 0.8" :ry="b * 0.72" /></g>
    <g class="arbol__flores"><use v-for="(b, i) in BROTES.slice(0, flores)" :key="i" href="#maquilishuat-flor" :class="`es-${b.c}`" :style="{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--t': b.t, '--g': `${b.g}deg` }" /></g>
    <g v-if="cayendo" class="arbol__petalos"><path v-for="n in 9" :key="n" d="M0 0c4-6 10-5 10 0s-6 6-10 0z" :style="{ '--x': `${40 + ((n * 73) % 320)}px`, '--d': `${(n * 0.53) % 3.6}s`, '--l': `${(n % 2 ? 1 : -1) * (14 + n * 3)}px` }" /></g>
  </svg>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { BROTES, COPA, RAMAS, floresDe } from '@/utils/mesa/arbol'

const props = defineProps<{ segundos: number; cayendo?: boolean }>()
const flores = computed(() => floresDe(props.segundos))
</script>
<style scoped>
.arbol { display: block; width: 100%; overflow: visible; }
.arbol__copa { fill: var(--copa, #f29dc2); transition: fill 700ms ease; } .arbol__copa.es-delante { fill: var(--copa-luz, #ffbdd8); }
:global(.es-cielo[data-cielo='noche']) { --copa: #a85f8b; --copa-luz: #c67da6; --tronco: #6d4536; }
:global(.es-cielo[data-cielo='foco']) { --copa: #3d2735; --copa-luz: #523347; --tronco: #4b362d; }
.arbol__tronco { fill: none; stroke: var(--tronco, #8a5a44); stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
.arbol use { fill: #ff9cc7; transform: translate(var(--x), var(--y)) rotate(var(--g)) scale(calc(var(--t) * 1.5)); animation: abrir 900ms var(--lau-asiento) backwards; }
.arbol .es-1 { fill: #ff7fb4; } .arbol .es-2 { fill: #ffb7d6; } .arbol .es-3 { fill: #f766a6; }
@keyframes abrir { from { transform: translate(var(--x), var(--y)) rotate(calc(var(--g) - 120deg)) scale(0); } }
.arbol__petalos path { fill: #ff9cc7; opacity: 0; animation: petalo 4.2s ease-in var(--d) 3; }
@keyframes petalo { 0% { opacity: 0; transform: translate(var(--x), 90px) rotate(0); } 12% { opacity: 1; } 85% { opacity: 0.9; } 100% { opacity: 0; transform: translate(calc(var(--x) + var(--l) * 2), 250px) rotate(420deg); } }
@media (prefers-reduced-motion: reduce) { .arbol use { animation: none; } .arbol__petalos { display: none; } }
</style>
