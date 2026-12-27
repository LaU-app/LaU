<template>
  <!-- Un bloque de enfoque: vacío, en marcha (se llena con el avance) o terminado -->
  <svg class="tomate" :class="{ 'es-lleno': lleno, 'es-actual': avance !== null }" viewBox="0 0 40 40" aria-hidden="true">
    <defs v-if="avance !== null"><clipPath :id="uid"><rect x="0" :y="37 - 29 * avance" width="40" height="40" /></clipPath></defs>
    <path class="tomate__hueco" :d="CUERPO" />
    <path v-if="lleno || avance !== null" class="tomate__carne" :d="CUERPO" :clip-path="avance !== null ? `url(#${uid})` : undefined" />
    <path class="tomate__hoja" d="M20 11.5c-1.6-3.6-5-4.6-8-3.6 1.6 2.8 3.6 3.8 5.400 4-1.200 1.200-1.600 2.800-1.400 4.200 2-.4 3.200-1.600 4-3 .8 1.400 2 2.600 4 3 .2-1.400-.2-3-1.400-4.200 1.800-.2 3.800-1.200 5.400-4-3-1-6.400 0-8 3.600z" />
    <path v-if="lleno" class="tomate__brillo" d="M10.500 21.500q.6-3.600 3.600-5.200" />
  </svg>
</template>
<script setup lang="ts">
withDefaults(defineProps<{ lleno?: boolean; avance?: number | null }>(), { avance: null })
const uid = `tm${Math.random().toString(36).slice(2, 8)}`
const CUERPO = 'M20 9.500C29 6.500 37 12 36.500 22.500 36 32 29 37 20 37S4 32 3.500 22.500C3 12 11 6.500 20 9.500z'
</script>
<style scoped>
.tomate { display: block; width: 100%; aspect-ratio: 1; overflow: visible; }
.tomate__hueco { fill: var(--es-hueco); }
.tomate__carne { fill: var(--es-tomate); }
.tomate__hoja { fill: var(--es-hueco); stroke: var(--lau-papel); stroke-width: 1.6; stroke-linejoin: round; paint-order: stroke; transition: fill 300ms ease; }
.es-lleno .tomate__hoja, .es-actual .tomate__hoja { fill: var(--es-hoja); }
.tomate__brillo { fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; opacity: 0.75; }
</style>
