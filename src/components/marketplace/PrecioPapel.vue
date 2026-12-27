<template>
  <!-- El precio es una etiqueta de papel con su agujero, colgada un poco torcida -->
  <span class="papelito" :class="`es-${tamano}`" :style="{ '--giro': `${giro}deg` }"><b>{{ texto ?? precio(valor) }}</b></span>
</template>

<script setup lang="ts">
import { precio } from '@/utils/mercado/textos'

withDefaults(defineProps<{ valor: string | number; giro?: number; texto?: string; tamano?: 'chico' | 'medio' | 'grande' }>(), { giro: -4, tamano: 'medio' })
</script>

<style scoped>
.papelito { display: inline-block; filter: drop-shadow(0 3px 4px rgba(11, 6, 28, 0.3)); transform: rotate(var(--giro)); transform-origin: 12px 50%; transition: transform 420ms var(--lau-asiento); }
.papelito b { position: relative; display: block; padding: 5px 12px 5px 25px; background: var(--lau-etiqueta); color: var(--lau-etiqueta-tinta); clip-path: polygon(12px 0, 100% 0, 100% 100%, 12px 100%, 0 50%); font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.1875rem; line-height: 1.25; font-variant-numeric: tabular-nums; }
.papelito b::before { content: ''; position: absolute; left: 11px; top: 50%; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: #5b5470; }
.es-chico b { padding: 3px 9px 3px 20px; font-size: 1rem; clip-path: polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%); } .es-chico b::before { left: 9px; width: 5px; height: 5px; margin-top: -2.5px; }
.es-grande b { padding: 9px 20px 9px 42px; font-size: 2.125rem; line-height: 1.15; clip-path: polygon(22px 0, 100% 0, 100% 100%, 22px 100%, 0 50%); } .es-grande b::before { left: 20px; width: 10px; height: 10px; margin-top: -5px; }
</style>
