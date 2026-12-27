<template>
  <div ref="raiz" class="vacio" role="status">
    <button v-if="pieza" type="button" class="vacio__piezas" aria-hidden="true" tabindex="-1" @click="jugar">
      <svg v-for="(s, i) in stickers" :key="s" :class="`vacio__${i}`" :viewBox="CAJA_STICKER" v-html="pintarSticker(s)" />
    </button>
    <h2>{{ titulo }}</h2>
    <p v-if="texto">{{ texto }}</p>
    <button v-if="accion" type="button" class="lau-boton lau-boton--primario" @click="$emit('accion')">{{ accion }}</button>
    <slot />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { aparecer, saltar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { CAJA_STICKER, STICKERS, pintarSticker } from '@/utils/stickers'

const props = defineProps({ titulo: { type: String, required: true }, texto: { type: String, default: '' }, accion: { type: String, default: '' }, pieza: { type: String, default: '' } })
defineEmits(['accion'])
const raiz = ref(null)
const COMPANIA = { lapiz: ['foco', 'estrella'], libreta: ['ojos', 'rayo'], taza: ['luna', 'nota'], carne: ['ojos', 'estrella'] }
const stickers = computed(() => [STICKERS[props.pieza] ? props.pieza : 'estrella', ...(COMPANIA[props.pieza] ?? ['foco', 'flor'])])
const llegar = () => raiz.value?.querySelectorAll('.vacio__piezas svg').forEach((el, i) => saltar(el, { transform: `translateY(70px) rotate(${i % 2 ? 60 : -60}deg) scale(0.3)`, opacity: 0 }, { delay: i * 80 }))
function jugar(e) {
  llegar()
  estallar(e.currentTarget, { stickers: stickers.value, cantidad: 12 })
}
onMounted(() => {
  aparecer(raiz.value)
  llegar()
})
</script>

<style scoped>
.vacio { display: grid; justify-items: center; gap: 8px; max-width: 420px; margin: 0 auto; padding: 32px 24px 40px; text-align: center; }
.vacio__piezas { position: relative; width: 200px; height: 132px; margin-bottom: 6px; padding: 0; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.vacio__piezas svg { position: absolute; overflow: visible; filter: drop-shadow(0 6px 7px rgba(11, 6, 28, 0.22)); animation: vacio-flota 3.8s ease-in-out infinite alternate; }
.vacio__0 { left: 46px; top: 14px; width: 108px; rotate: -7deg; }
.vacio__1 { left: 0; top: 4px; width: 58px; rotate: 12deg; animation-delay: -1.3s !important; }
.vacio__2 { right: 0; bottom: 6px; width: 52px; rotate: -12deg; animation-delay: -2.4s !important; }
@keyframes vacio-flota { from { transform: translateY(-5px) rotate(-3deg); } to { transform: translateY(6px) rotate(3deg); } }
.vacio h2 { font-size: 1.3125rem; }
.vacio p { margin: 0 0 8px; color: var(--lau-tinta-2); }
</style>
