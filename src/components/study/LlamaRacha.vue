<template>
  <!-- La racha: una llama despierta si hoy ya sumaste, dormida si falta -->
  <svg class="llama" :class="{ 'es-dormida': !viva }" viewBox="-8 -8 136 156" aria-hidden="true">
    <path class="llama__borde" :d="FUERA" />
    <path class="llama__fuera" :d="FUERA" />
    <path class="llama__dentro" d="M61 58c4 14 25 23 25 45 0 17-12 28-27 28s-27-11-27-27c0-12 8-18 11-28 5 3 7 7 8 12 7-7 11-17 10-30z" />
    <g class="llama__cara"><template v-if="viva"><circle cx="48" cy="99" r="5" /><circle cx="71" cy="99" r="5" /><path d="M52 109q7.500 8 15 0" /></template><template v-else><path d="M42 100q6 5 12 0M65 100q6 5 12 0M56 112h8" /></template></g>
  </svg>
</template>
<script setup lang="ts">
defineProps<{ viva: boolean }>()
const FUERA = 'M66 2c6 24 46 40 46 82 0 32-24 54-53 54S6 117 6 86c0-22 13-33 19-52 9 5 13 12 15 21C54 42 66 24 66 2z'
</script>
<style scoped>
.llama { display: block; width: 100%; overflow: visible; }
.llama__borde { fill: #fff; stroke: #fff; stroke-width: 13; stroke-linejoin: round; }
.llama__fuera { fill: #ff5a1f; transition: fill 500ms ease; }
.llama__dentro { fill: #ffd23f; transition: fill 500ms ease; }
.llama__cara { fill: #2b0a02; }
.llama__cara path { fill: none; stroke: #2b0a02; stroke-width: 4; stroke-linecap: round; }
.es-dormida .llama__fuera { fill: #9aa3b5; }
.es-dormida .llama__dentro { fill: #cfd5e2; }
</style>
