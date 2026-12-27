<template>
  <!-- Mercadería colgada del toldo: péndulos que se empujan con el dedo -->
  <div ref="raiz" class="colgados" aria-hidden="true">
    <button v-for="(p, i) in piezas" :key="p" type="button" tabindex="-1" class="colgado" :class="`en-${i + 1}`" @click="empujar" @pointerenter="empujar"><span class="colgado__hilo" /><PiezaMercado :id="p" /></button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import PiezaMercado from './PiezaMercado.vue'
import { animar } from '@/utils/movimiento'

const props = defineProps<{ piezas: string[] }>()
const raiz = ref<HTMLElement | null>(null)
const vaiven = (g: number) => [g, -g * 0.68, g * 0.42, -g * 0.24, g * 0.1, 0].map((n) => ({ rotate: `${n}deg` }))
const empujar = (e: Event) => { const el = e.currentTarget as HTMLElement; if (!el.getAnimations().some((a) => a.id === 'empuje')) { const a = animar(el, vaiven(Math.random() > 0.5 ? 20 : -20), { duration: 2100, easing: 'ease-in-out' }); if (a) a.id = 'empuje' } }
const colgar = () => Array.from(raiz.value?.children ?? []).forEach((el, i) => {
  animar(el, [{ translate: '0 -115%' }, { translate: '0 0' }], { duration: 460, delay: 160 + i * 90, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' })
  animar(el, vaiven(i % 2 ? 15 : -17), { duration: 2400, delay: 420 + i * 90, easing: 'ease-in-out' })
})
onMounted(colgar)
watch(() => props.piezas.join(), () => nextTick(colgar))
</script>

<style scoped>
.colgados { position: absolute; inset: 6px 0 0; pointer-events: none; }
.colgado { position: absolute; top: 0; padding: 0; border: 0; background: none; transform-origin: 50% 0; animation: pendulo 3.4s ease-in-out infinite alternate; pointer-events: auto; cursor: grab; -webkit-tap-highlight-color: transparent; }
.colgado__hilo { display: block; width: 2px; margin: 0 auto -4px; background: var(--lau-tinta-3); }
.en-1 { right: 10px; width: 92px; } .en-1 .colgado__hilo { height: 62px; }
.en-2 { right: 100px; width: 56px; animation-delay: -1.2s; } .en-2 .colgado__hilo { height: 46px; }
.en-3 { right: 2px; width: 50px; animation-delay: -2.1s; animation-duration: 2.8s; } .en-3 .colgado__hilo { height: 152px; }
@keyframes pendulo { from { transform: rotate(-3.2deg); } to { transform: rotate(3.2deg); } }
@media (max-width: 374px) { .en-1 { width: 78px; } .en-2 { display: none; } }
@media (min-width: 768px) {
  .en-1 { right: 34px; width: 128px; } .en-1 .colgado__hilo { height: 70px; }
  .en-2 { right: 178px; width: 84px; } .en-2 .colgado__hilo { height: 104px; }
  .en-3 { right: 276px; width: 66px; } .en-3 .colgado__hilo { height: 60px; }
}
@media (min-width: 768px) and (max-width: 1099px) { .en-3 { display: none; } }
@media (prefers-reduced-motion: reduce) { .colgado { animation: none; } }
</style>
