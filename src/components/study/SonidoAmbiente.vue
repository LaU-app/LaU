<template>
  <div class="sonido" role="group" aria-label="Sonido de ambiente">
    <div class="sonido__fila">
      <button v-for="s in SONIDOS" :key="s.id" type="button" class="sonido__boton" :class="`es-${s.id}`" :aria-pressed="ambiente.sonido === s.id" @click="alternarSonido(s.id)">
        <svg viewBox="0 0 40 40" aria-hidden="true" v-html="DIBUJOS[s.id]" /><span>{{ s.texto }}</span>
      </button>
    </div>
    <div class="sonido__volumen" :class="{ 'es-abierto': ambiente.sonido }" :inert="!ambiente.sonido || undefined">
      <div><label><ion-icon :icon="volumeLowOutline" aria-hidden="true" /><span class="solo-lector">Volumen del ambiente</span><input v-model.number="ambiente.volumen" type="range" min="0.05" max="1" step="0.05" :style="{ '--v': `${ambiente.volumen * 100}%` }" /><ion-icon :icon="volumeHighOutline" aria-hidden="true" /></label></div>
    </div>
    <p class="sonido__nota" role="status">{{ nota }}</p>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { volumeHighOutline, volumeLowOutline } from 'ionicons/icons'
import { SONIDOS, alternarSonido, ambiente, enEspera } from '@/utils/estudio/ambiente'
import { reproductor } from '@/utils/reproductor'

const DIBUJOS = {
  lluvia: '<path d="M12 23a8 8 0 0 1 0-16 11 11 0 0 1 20 3 6.500 6.500 0 0 1-1 13z" fill="currentColor"/><g class="cae" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M13 28l-2 5"/><path d="M21 28l-2 6"/><path d="M29 28l-2 5"/></g>',
  cafe: '<path d="M7 17h22v9a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z" fill="currentColor"/><path d="M29 20h2a4 4 0 0 1 0 9h-3" fill="none" stroke="currentColor" stroke-width="3"/><g class="sube" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M14 12q-2.500-3 0-6"/><path d="M22 12q-2.500-3 0-6"/></g>',
  marron: '<g class="late" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"><path d="M6 17v6"/><path d="M13 11v18"/><path d="M20 6v28"/><path d="M27 12v16"/><path d="M34 17v6"/></g>',
}
const nota = computed(() => {
  if (!ambiente.sonido) return ''
  if (ambiente.preparando) return 'Preparando el sonido…'
  return enEspera.value ? (reproductor.sonando ? 'Espera a que termine tu música.' : 'Vuelve cuando sigás con el enfoque.') : ''
})
</script>
<style scoped>
.sonido__fila { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.sonido__boton { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 76px; padding: 8px 4px; border: 0; border-radius: 18px; background: var(--lau-superficie-2); color: var(--lau-tinta-2); font-size: 0.9375rem; font-weight: 650; line-height: 1.15; transition: background-color 220ms ease, color 220ms ease, transform 160ms var(--lau-curva); }
.sonido__boton:active { transform: scale(0.94); }
.sonido__boton svg { width: 34px; height: 34px; overflow: visible; }
.sonido__boton[aria-pressed='true'] { color: #fff; }
.es-lluvia[aria-pressed='true'] { background: #0054e9; }
.es-cafe[aria-pressed='true'] { background: #a83a0c; }
.es-marron[aria-pressed='true'] { background: #6b3fa8; }
/* Al encenderse el dibujo se mueve unas vueltas y se queda quieto */
[aria-pressed='true'] :deep(.cae path) { animation: cae 0.7s linear 5; }
[aria-pressed='true'] :deep(.sube path) { animation: sube 1.4s ease-in-out 3; }
[aria-pressed='true'] :deep(.late path) { transform-box: fill-box; transform-origin: center; animation: late 0.9s ease-in-out 5; }
:deep(path:nth-child(2)) { animation-delay: 0.15s !important; }
:deep(path:nth-child(3)) { animation-delay: 0.3s !important; }
@keyframes cae { from { transform: translate(2px, -5px); opacity: 0; } 40% { opacity: 1; } to { transform: translate(-1px, 4px); opacity: 0; } }
@keyframes sube { from { transform: translateY(4px); opacity: 0; } 50% { opacity: 1; } to { transform: translateY(-4px); opacity: 0; } }
@keyframes late { 50% { transform: scaleY(0.45); } }
.sonido__volumen { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 320ms var(--lau-desliza); }
.sonido__volumen.es-abierto { grid-template-rows: 1fr; }
.sonido__volumen > div { min-height: 0; overflow: hidden; }
.sonido__volumen label { display: flex; align-items: center; gap: 10px; padding: 8px 4px 0; color: var(--lau-tinta-2); font-size: 1.25rem; }
.sonido__volumen input { flex: 1; min-width: 0; height: 44px; margin: 0; background: none; appearance: none; cursor: pointer; }
.sonido__volumen input::-webkit-slider-runnable-track { height: 8px; border-radius: 8px; background: linear-gradient(to right, var(--lau-tinta) var(--v), var(--es-hueco) var(--v)); }
.sonido__volumen input::-webkit-slider-thumb { width: 26px; height: 26px; margin-top: -9px; border: 3px solid var(--lau-tinta); border-radius: 50%; background: var(--lau-superficie); appearance: none; }
.sonido__volumen input::-moz-range-track { height: 8px; border-radius: 8px; background: var(--es-hueco); }
.sonido__volumen input::-moz-range-progress { height: 8px; border-radius: 8px; background: var(--lau-tinta); }
.sonido__volumen input::-moz-range-thumb { width: 20px; height: 20px; border: 3px solid var(--lau-tinta); border-radius: 50%; background: var(--lau-superficie); }
.sonido__nota { font-size: 0.9375rem; color: var(--lau-tinta-2); text-align: center; }
.sonido__nota:empty { display: none; }
@media (prefers-reduced-motion: reduce) { .sonido :deep(path) { animation: none !important; } .sonido__volumen { transition: none; } }
</style>
