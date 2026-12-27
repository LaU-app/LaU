<template>
  <img v-if="imagen" class="pegatina" :src="imagen" alt="" width="66" height="66" loading="lazy" decoding="async" draggable="false" />
  <svg v-else-if="o.tipo !== 'texto'" class="pegatina" :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker(o.valor)" />
  <span v-else class="texto" :class="`es-${e.forma}`" :style="{ '--c': color, '--t': claro ? '#15121c' : '#fff' }">{{ o.valor || 'Tu texto' }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { pideTinta } from '@/utils/avatar/forma'
import { COLORES_TEXTO, partirEstilo } from '@/utils/rincon'
import { CAJA_STICKER, pintarSticker, urlSticker } from '@/utils/stickers'

const props = defineProps({ o: { type: Object, required: true } })
const imagen = computed(() => (props.o.tipo === 'texto' ? null : props.o.url ?? urlSticker(props.o.valor)))
const e = computed(() => partirEstilo(props.o.estilo))
const color = computed(() => COLORES_TEXTO[e.value.color])
const claro = computed(() => pideTinta(color.value))
</script>

<style scoped>
.pegatina { display: block; width: 66px; height: 66px; object-fit: contain; overflow: visible; filter: drop-shadow(0 4px 5px rgba(11, 6, 28, 0.26)); }
.texto { display: block; width: max-content; max-width: 190px; color: var(--t); font-family: var(--lau-titular); font-weight: 700; font-size: 1.0625rem; line-height: 1.15; text-align: center; text-wrap: balance; overflow-wrap: anywhere; user-select: none; }
.es-papel { padding: 6px 13px 7px; border-radius: 3px 5px 2px 6px / 5px 2px 6px 3px; background: var(--c); box-shadow: 0 2px 3px rgba(11, 18, 36, 0.18), 0 8px 14px -8px rgba(11, 18, 36, 0.45); }
.es-pastilla { padding: 7px 15px 8px; border: 3px solid #fff; border-radius: 24px; background: var(--c); box-shadow: 0 5px 12px -4px rgba(11, 6, 28, 0.4); }
.es-globo { position: relative; padding: 9px 15px 10px; border-radius: 20px 20px 20px 4px; background: var(--c); box-shadow: 0 5px 12px -4px rgba(11, 6, 28, 0.4); }
.es-titular { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; color: var(--c); -webkit-text-stroke: 7px #fff; paint-order: stroke fill; filter: drop-shadow(0 3px 3px rgba(11, 6, 28, 0.25)); }
</style>
