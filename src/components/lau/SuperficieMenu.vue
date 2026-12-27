<template>
  <!--
    Fondo de las piezas del menú y del reproductor: papel o, con «Menú de Cristal», el cristal que refracta.
    La refracción usa backdrop-filter con un filtro SVG, que solo dibuja Chromium (Android y escritorio).
    En los demás queda un translúcido con desenfoque; sin backdrop-filter o con menos transparencia, el fondo sólido.
  -->
  <span class="superficie" :class="{ 'es-cristal': isGlassMode, 'es-translucida': isGlassMode && !refracta, 'es-densa': densa }" aria-hidden="true">
    <LiquidGlassBox v-if="isGlassMode && refracta && ancho > 0" :height="alto" :width="ancho" :depth="7" :radius="alto / 2" :strength="100" :chromatic-aberration="3" :blur="1.8" />
  </span>
</template>

<script setup>
import { defineAsyncComponent } from 'vue'
import { refracta, useGlassMode } from '@/utils/useGlassMode'

const LiquidGlassBox = defineAsyncComponent(() => import('@/components/LiquidGlassBox.vue'))
defineProps({ ancho: { type: Number, default: 0 }, alto: { type: Number, default: 64 }, densa: Boolean })
const { isGlassMode } = useGlassMode()
</script>

<style scoped>
.superficie { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; background: var(--lau-superficie); box-shadow: 0 0 0 1px var(--lau-linea), 0 8px 24px -6px rgba(23, 12, 40, 0.2); }
.es-cristal { background: rgba(255, 255, 255, 0.42); box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.4), 0 6px 20px rgba(23, 12, 40, 0.16); }
/* Detrás de texto hace falta más fondo para leer */
.es-cristal.es-densa { background: rgba(255, 255, 255, 0.78); }
.es-translucida { background: rgba(255, 255, 255, 0.72); -webkit-backdrop-filter: blur(18px) saturate(1.6); backdrop-filter: blur(18px) saturate(1.6); }
.ion-palette-dark .es-cristal { background: rgba(26, 32, 44, 0.42); box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.1), 0 6px 20px rgba(0, 0, 0, 0.5); }
.ion-palette-dark .es-cristal.es-densa { background: rgba(26, 32, 44, 0.82); }
.ion-palette-dark .es-translucida { background: rgba(26, 32, 44, 0.74); }
/* Destello del borde, como en el menú original */
.es-cristal::after { content: ''; position: absolute; inset: 0; padding: 1.6px; border-radius: inherit; background: conic-gradient(from -45deg, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.04) 60deg 150deg, rgba(0, 0, 0, 0.2) 180deg, rgba(0, 0, 0, 0.04) 210deg 300deg, rgba(0, 0, 0, 0.3)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.ion-palette-dark .es-cristal::after { background: conic-gradient(from -45deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.04) 60deg 150deg, rgba(190, 160, 255, 0.4) 180deg, rgba(255, 255, 255, 0.04) 210deg 300deg, rgba(255, 255, 255, 0.5)); }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .es-cristal { background: var(--lau-superficie) !important; } }
@media (prefers-reduced-transparency: reduce) { .es-cristal { background: var(--lau-superficie) !important; } }
</style>
