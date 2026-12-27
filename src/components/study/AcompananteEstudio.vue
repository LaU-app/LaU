<template>
  <!-- Quien estudia, asomándose detrás del reloj: se concentra, espera, festeja o se duerme según el momento -->
  <div ref="raiz" class="compa" :class="`compa--${animo}`">
    <button type="button" class="compa__figura" tabindex="-1" aria-hidden="true" @click="saludar"><RetratoFicha amplio :persona="persona" :gesto="gesto" /></button>
    <span v-if="animo === 'duerme'" class="compa__zeta" aria-hidden="true"><b>z</b><b>z</b><b>Z</b></span>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import { animar, saltar } from '@/utils/movimiento'
import { estallar } from '@/utils/estudio/fiesta'

export type Animo = 'listo' | 'concentrado' | 'espera' | 'festeja' | 'duerme' | 'sorpresa'
const props = defineProps<{ persona?: Record<string, any>; animo: Animo; audifonos?: boolean }>()
const raiz = ref<HTMLElement | null>(null)
const GESTOS: Record<Animo, Record<string, string> | undefined> = {
  listo: undefined,
  concentrado: { ojos: 'grandes', cejas: 'rectas', boca: 'recta', mirada: 'frente' },
  espera: { ojos: 'grandes', cejas: 'una', boca: 'lado', mirada: 'arriba' },
  festeja: { ojos: 'felices', cejas: 'altas', boca: 'risa' },
  duerme: { ojos: 'felices', cejas: 'arqueadas', boca: 'sonrisa' },
  sorpresa: { ojos: 'grandes', cejas: 'altas', boca: 'sorpresa', mirada: 'arriba' },
}
const gesto = computed(() => (props.audifonos ? { ...GESTOS[props.animo], adorno: 'audifonos' } : GESTOS[props.animo]))
const figura = () => raiz.value?.querySelector('.compa__figura') as HTMLElement | null
function saludar() {
  animar(figura(), [{ transform: 'none' }, { transform: 'translateY(-26px) rotate(-5deg)' }, { transform: 'translateY(4px) rotate(3deg)' }, { transform: 'none' }], { duration: 620 })
  estallar(figura(), { stickers: ['corazon', 'estrella', 'lapiz'], cantidad: 8 })
}
onMounted(() => saltar(figura(), { transform: 'translateY(70%)' }, { con: 'suave', delay: 120 }))
watch(() => props.animo, (a, antes) => {
  if (a === 'festeja') animar(figura(), [{ transform: 'none' }, { transform: 'translateY(-44px) rotate(-7deg)' }, { transform: 'none' }, { transform: 'translateY(-26px) rotate(6deg)' }, { transform: 'none' }], { duration: 1100 })
  else if (a !== 'sorpresa' && antes !== 'sorpresa') saltar(figura(), { transform: 'translateY(26px) scale(0.96)' })
})
</script>
<style scoped>
.compa { position: relative; }
.compa__figura { display: block; width: 100%; padding: 0; border: 0; background: none; }
/* Dormido se ladea un poco sobre el reloj */
.compa :deep(.retrato-ficha) { transition: rotate 700ms var(--lau-asiento), translate 700ms var(--lau-asiento); transform-origin: 50% 90%; }
.compa--duerme :deep(.retrato-ficha) { rotate: 7deg; translate: 4px 10px; }
.compa--espera :deep(.retrato-ficha) { rotate: -4deg; }
/* Concentrado o dormido no parpadea: durante la sesión nada se redibuja sin motivo */
:is(.compa--concentrado, .compa--duerme) :deep(.parpado) { animation: none !important; }
.compa__zeta { position: absolute; right: -4%; top: 34%; font-family: var(--lau-marquesina); color: var(--cielo-tinta); pointer-events: none; }
.compa__zeta b { position: absolute; font-weight: 400; animation: zeta 4.8s ease-in-out 4 both; }
.compa__zeta b:nth-child(1) { font-size: 1.125rem; }
.compa__zeta b:nth-child(2) { left: 13px; top: -19px; font-size: 1.375rem; animation-delay: 0.5s; }
.compa__zeta b:nth-child(3) { left: 29px; top: -44px; font-size: 1.75rem; animation-delay: 1s; }
@keyframes zeta { 0% { opacity: 0; transform: translate(-10px, 14px) scale(0.6); } 25%, 70% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translate(8px, -14px); } }
@media (prefers-reduced-motion: reduce) { .compa__zeta b { animation: none; } .compa :deep(.retrato-ficha) { transition: none; } }
</style>
