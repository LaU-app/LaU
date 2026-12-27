<template>
  <div class="galeria" :class="{ 'esta-agotado': agotado }">
    <ul v-if="fotos.length" ref="pista" class="galeria__pista" :tabindex="fotos.length > 1 ? 0 : undefined" :aria-label="`Fotos de ${nombre}`" role="list" @scroll.passive="medir" @keydown.right.prevent="ir(actual + 1)" @keydown.left.prevent="ir(actual - 1)">
      <li v-for="(foto, i) in fotos" :key="foto.id"><img v-if="!rotas.has(foto.id)" :src="foto.url" :alt="fotos.length > 1 ? `${nombre}, foto ${i + 1} de ${fotos.length}` : nombre" :loading="i ? 'lazy' : 'eager'" @error="rotas.add(foto.id)" /><PiezaMercado v-else :id="pieza" /></li>
    </ul>
    <div v-else class="galeria__pista galeria__nada"><PiezaMercado :id="pieza" /></div>
    <span v-if="agotado" class="galeria__sello">Agotado</span>
    <div v-if="fotos.length > 1" v-marca:pastilla class="galeria__minis" role="group" aria-label="Elegir foto">
      <button v-for="(foto, i) in fotos" :key="foto.id" type="button" :aria-pressed="i === actual" :aria-label="`Foto ${i + 1}`" @click="ir(i)"><img :src="foto.url" alt="" loading="lazy" /></button>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import PiezaMercado from './PiezaMercado.vue'
import { movimientoReducido } from '@/utils/movimiento'
import type { ProductImage } from '@/types/marketplace'

const props = defineProps<{ fotos: ProductImage[]; nombre: string; pieza: string; agotado?: boolean }>()
const pista = ref<HTMLElement | null>(null)
const actual = ref(0)
const rotas = reactive(new Set<number>())
const medir = () => { const el = pista.value; if (el) actual.value = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) }
function ir(i: number) {
  const el = pista.value, n = Math.max(0, Math.min(i, props.fotos.length - 1))
  el?.scrollTo({ left: n * el.clientWidth, behavior: movimientoReducido() ? 'auto' : 'smooth' })
}
watch(() => props.fotos.map((f) => f.id).join(), () => { actual.value = 0; pista.value?.scrollTo({ left: 0 }) })
</script>

<style scoped>
.galeria { position: relative; }
.galeria__pista { display: flex; aspect-ratio: 1 / 0.94; margin: 0; padding: 0; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scrollbar-width: none; list-style: none; background: var(--lau-superficie-2); }
.galeria__pista::-webkit-scrollbar { display: none; }
.galeria__pista li { display: grid; place-items: center; flex: 0 0 100%; height: 100%; scroll-snap-align: center; scroll-snap-stop: always; }
.galeria__pista img { width: 100%; height: 100%; min-height: 0; object-fit: cover; }
.galeria__pista .pieza-mercado { width: 42%; rotate: -8deg; }
.galeria__nada { display: grid; place-items: center; background: color-mix(in srgb, var(--puesto) 18%, var(--lau-superficie)); }
.galeria__minis { position: absolute; right: 12px; bottom: 12px; display: flex; gap: 4px; padding: 4px; border-radius: 16px; background: rgba(255, 255, 255, 0.92); box-shadow: 0 4px 14px rgba(11, 6, 28, 0.24); }
.galeria__minis button { width: 44px; height: 44px; padding: 4px; border: 0; border-radius: 13px; background: none; cursor: pointer; }
.galeria__minis img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 9px; }
.galeria__minis :deep(.marca-viva) { border-radius: 13px; background: var(--lau-marca); }
.galeria__sello { position: absolute; left: 50%; top: 42%; padding: 6px 24px; border: 4px solid #b3261e; border-radius: 14px; background: rgba(255, 253, 245, 0.92); color: #b3261e; font-family: var(--lau-marquesina); font-size: 1.875rem; transform: translate(-50%, -50%) rotate(-12deg); }
.esta-agotado .galeria__pista img { filter: grayscale(1); opacity: 0.6; }
@media (min-width: 1100px) { .galeria__pista { border-radius: 30px; } }
</style>
