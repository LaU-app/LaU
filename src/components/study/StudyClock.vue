<template>
  <strong class="digitos" :class="{ 'es-largo': value.length > 5 }" aria-hidden="true"><span v-for="(digit, index) in value" :key="value.length - index" class="digito" :class="{ 'es-dos-puntos': digit === ':' }"><Transition name="tic"><span :key="digit">{{ digit }}</span></Transition></span></strong>
</template>
<script setup lang="ts">
defineProps<{ value: string }>()
</script>
<style scoped>
/* Ancho fijo por cifra: el tiempo no baila. Reloj LaU no tiene ceros con diagonal */
.digitos { display: flex; justify-content: center; font-family: 'Reloj LaU', var(--lau-titular); font-size: var(--cifra, 74px); line-height: 1.06; font-weight: 800; font-variant-numeric: tabular-nums; }
.digitos.es-largo { font-size: calc(var(--cifra, 74px) * 0.82); }
.digito { position: relative; display: inline-block; width: 0.6em; text-align: center; overflow: hidden; }
.digito > span { display: block; }
.es-dos-puntos { width: 0.26em; }
.es-dos-puntos > span { margin-inline: -0.08em; }
.tic-enter-active { transition: transform 0.36s var(--lau-asiento), opacity 0.16s; }
.tic-leave-active { position: absolute; inset: 0; transition: transform 0.22s var(--lau-desliza), opacity 0.16s; }
.tic-enter-from { transform: translateY(70%); opacity: 0; }
.tic-leave-to { transform: translateY(-70%); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .tic-enter-active, .tic-leave-active { transition: none; } }
</style>
