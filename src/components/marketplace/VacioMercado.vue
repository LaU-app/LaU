<template>
  <div ref="raiz" class="vacio" role="status">
    <button type="button" class="vacio__pieza" tabindex="-1" aria-hidden="true" @click="caer"><PiezaMercado :id="pieza" /></button>
    <h2>{{ titulo }}</h2>
    <p>{{ texto }}</p>
    <button v-if="accion" type="button" class="lau-boton lau-boton--primario" @click="$emit('accion')">{{ accion }}</button>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PiezaMercado from './PiezaMercado.vue'
import { animar, aparecer } from '@/utils/movimiento'

defineProps<{ pieza: string; titulo: string; texto: string; accion?: string }>()
defineEmits<{ (e: 'accion'): void }>()
const raiz = ref<HTMLElement | null>(null)
/** Cae, rebota y queda torcida, como quien suelta algo en el mostrador */
function caer() {
  const el = raiz.value?.querySelector('.vacio__pieza')
  if (el) animar(el, [{ transform: 'translateY(-150px) rotate(-38deg)', opacity: 0, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' }, { transform: 'translateY(0) rotate(9deg) scale(1.08, 0.88)', opacity: 1, offset: 0.42, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' }, { transform: 'translateY(-34px) rotate(4deg)', offset: 0.64, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' }, { transform: 'translateY(0) rotate(-2deg) scale(1.03, 0.96)', offset: 0.84 }, { transform: 'none' }], { duration: 900 })
}
onMounted(() => { aparecer(raiz.value); caer() })
</script>

<style scoped>
.vacio { display: grid; justify-items: center; gap: 8px; max-width: 400px; margin: 0 auto; padding: 26px 16px 40px; text-align: center; }
.vacio__pieza { width: 138px; margin-bottom: 10px; padding: 0; border: 0; background: none; rotate: -6deg; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.vacio h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; line-height: 1.1; letter-spacing: 0; }
.vacio p { margin: 0 0 10px; color: var(--lau-tinta-2); line-height: 1.4; }
</style>
