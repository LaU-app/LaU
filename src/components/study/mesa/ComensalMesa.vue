<template>
  <!-- Alguien en la mesa: su retrato asomado, lo que le pasa ahora y la tarjeta con su nombre -->
  <div class="comensal" :class="[`es-${estado}`, { 'es-yo': yo, 'es-elegido': elegido}]" :style="lugar">
    <button type="button" class="comensal__figura" :aria-label="`${persona.name}, ${TEXTO_ESTADO[estado]}${persona.tema ? `. Estudia ${persona.tema}` : ''}${yo ? '. Sos vos' : '. Tocá para mandarle algo'}`" :aria-pressed="yo ? undefined : elegido" @click="$emit('tocar')">
      <span ref="cuerpo" class="comensal__cuerpo"><RetratoFicha amplio :persona="persona" :gesto="gesto" /></span>
      <span v-if="estado === 'pausa'" class="comensal__senal"><svg :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker('taza')" /></span>
    </button>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import type { Miembro } from '@/types/mesa'
import type { Asiento } from '@/utils/mesa/asientos'
import { TEXTO_ESTADO, type Estado } from '@/utils/mesa/estado'
import { animar } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'

const props = defineProps<{ persona: Miembro; asiento: Asiento; estado: Estado; yo: boolean; elegido: boolean; contento: boolean }>()
defineEmits(['tocar'])
const cuerpo = ref<HTMLElement | null>(null)
const lugar = computed(() => ({ '--x': props.asiento.x, '--y': props.asiento.y, '--a': props.asiento.ancho, '--g': `${props.asiento.giro}deg` }))
const gesto = computed(() => (props.contento ? { ojos: 'felices', boca: 'risa', cejas: 'altas' } : {
  enfoque: { ojos: 'grandes', cejas: 'rectas', boca: 'recta', mirada: 'frente' }, pausa: { ojos: 'grandes', cejas: 'una', boca: 'lado', mirada: 'arriba' },
  descanso: props.persona.id % 3 ? { ojos: 'felices', cejas: 'altas', boca: 'sonrisa' } : { ojos: 'grandes', cejas: 'altas', boca: 'risa', mirada: 'arriba' }, presente: undefined, ausente: undefined,
}[props.estado]))
const brincar = () => animar(cuerpo.value, [{ transform: 'none' }, { transform: 'translateY(-26%) rotate(-7deg) scale(1.06)' }, { transform: 'translateY(4%) scale(1.05, 0.93)' }, { transform: 'none' }], { duration: 620 })
defineExpose({ brincar, elemento: cuerpo })
</script>
<style scoped>
.comensal { position: absolute; z-index: 1; left: calc(50% + var(--x) * var(--r)); top: calc(var(--cy) + var(--y) * var(--r)); width: calc(var(--a) * var(--r)); transform: translate(-50%, -50%) rotate(var(--g)); transition: left 620ms var(--lau-asiento), top 620ms var(--lau-asiento), width 620ms var(--lau-asiento), transform 620ms var(--lau-asiento); }
.comensal__figura { display: block; position: relative; width: 100%; padding: 0; border: 0; border-radius: 24px; background: none; }
.comensal__cuerpo { display: block; transform-origin: 50% 100%; transition: opacity 400ms ease, filter 400ms ease, translate 500ms var(--lau-asiento); }
.es-ausente .comensal__cuerpo { opacity: 0.42; filter: grayscale(1); translate: 0 8%; }
.es-pausa .comensal__cuerpo { opacity: 0.82; translate: 0 6%; }
.es-elegido .comensal__cuerpo { translate: 0 -7%; }
.comensal__senal { position: absolute; right: 2%; bottom: 14%; width: 34%; animation: humea 2.4s ease-in-out 4 alternate; }
.comensal__senal svg { display: block; overflow: visible; filter: drop-shadow(0 3px 4px rgba(20, 12, 40, 0.3)); }
@keyframes humea { to { transform: translateY(-3px) rotate(4deg); } }
.es-derecha /* Concentrados no parpadean: en el bloque nada se redibuja sin motivo */
.es-enfoque :deep(.parpado) { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .comensal, .comensal__cuerpo { transition: none; } .comensal__senal { animation: none; } }
</style>
