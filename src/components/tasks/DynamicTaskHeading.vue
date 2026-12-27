<template>
  <h1 class="frase es-titular" :aria-label="`Tareas. ${current} LaU`">
    <span class="frase__linea" aria-hidden="true"><Transition name="frase"><span :key="current">{{ current }}</span></Transition></span>
    <span aria-hidden="true">LaU</span>
  </h1>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { movimientoReducido } from '@/utils/movimiento'
// Solo cambia la parte variable: "LaU" es el ancla fija del encabezado. Voseo salvadoreño, jugando con "ir a la U".
const phrases = ['Hoy toca', 'Estudiá en', 'Avanzá con', 'Organizate con', 'Enfocate en', 'Al día con', 'Nos vemos en']
const index = ref(0), current = computed(() => phrases[index.value])
let rotation: ReturnType<typeof setInterval> | undefined
onMounted(() => { if (!movimientoReducido()) rotation = setInterval(() => { if (document.visibilityState === 'visible') index.value = (index.value + 1) % phrases.length }, 5200) })
onBeforeUnmount(() => clearInterval(rotation))
</script>
<style scoped>
.frase { display: grid; }
.frase__linea { position: relative; display: block; overflow: hidden; white-space: nowrap; padding-bottom: 0.12em; margin-bottom: -0.12em; }
.frase__linea > span { display: block; }
.frase-enter-active { transition: transform 620ms var(--lau-asiento), opacity 240ms ease; }
.frase-leave-active { position: absolute; inset: 0; transition: transform 360ms var(--lau-desliza), opacity 200ms ease; }
.frase-enter-from { transform: translateY(100%); opacity: 0; }
.frase-leave-to { transform: translateY(-100%); opacity: 0; }
</style>
