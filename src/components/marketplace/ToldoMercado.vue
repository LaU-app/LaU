<template>
  <!-- El toldo del puesto. Cada faldón cae con su propio resorte y se mece cuando el dedo o el cursor le pasa cerca. -->
  <div ref="toldo" class="toldo" :style="{ '--tela': color, '--faldones': n }" aria-hidden="true" @pointermove="mecer"><i v-for="i in n" :key="i" /></div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { animar, saltar } from '@/utils/movimiento'

const props = withDefaults(defineProps<{ color?: string; n?: number }>(), { color: 'var(--lau-marca)', n: 11 })
const toldo = ref<HTMLElement | null>(null)
const faldones = () => Array.from(toldo.value?.children ?? []) as HTMLElement[]
onMounted(() => faldones().forEach((el, i) => saltar(el, { transform: 'scaleY(0)' }, { delay: i * 26, hasta: { transform: 'none' } as never })))
// Al cambiar de puesto, una ola recorre la tela
watch(() => props.color, () => faldones().forEach((el, i) => animar(el, [{ transform: 'none' }, { transform: 'scaleY(0.62)', offset: 0.35 }, { transform: 'scaleY(1.14)', offset: 0.7 }, { transform: 'none' }], { duration: 460, delay: i * 24 })))
let ultimo = -1
function mecer(e: PointerEvent) {
  const caja = toldo.value?.getBoundingClientRect()
  if (!caja) return
  const i = Math.floor(((e.clientX - caja.left) / caja.width) * props.n)
  if (i === ultimo) return
  ultimo = i
  animar(faldones()[i], [{ transform: 'none' }, { transform: 'scaleY(1.24) skewX(5deg)', offset: 0.3 }, { transform: 'scaleY(0.93) skewX(-3deg)', offset: 0.65 }, { transform: 'none' }], { duration: 620 })
}
</script>

<style scoped>
.toldo { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(var(--faldones), minmax(0, 1fr)); height: 50px; filter: drop-shadow(0 8px 8px rgba(11, 6, 28, 0.16)); }
.toldo i { transform-origin: 50% 0; border-radius: 0 0 50% 50% / 0 0 22px 22px; background: linear-gradient(rgba(11, 6, 28, 0.2), transparent 38%) #ffffff; }
.toldo i:nth-child(odd) { background-color: var(--tela); transition: background-color 420ms ease; }
@media (min-width: 768px) { .toldo { height: 58px; } .toldo i:first-child { border-top-left-radius: 16px 16px; } .toldo i:last-child { border-top-right-radius: 16px 16px; } }
</style>
