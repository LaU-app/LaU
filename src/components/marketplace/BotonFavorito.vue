<template>
  <button ref="boton" type="button" class="corazon" :class="{ 'es-suyo': guardado, 'con-texto': conTexto }" :aria-pressed="guardado" :aria-label="`Guardar ${producto.name}`" @click.stop="tocar">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="CORAZON" /></svg><span v-if="conTexto">{{ guardado ? 'Guardado' : 'Guardar' }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { animar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { favoritos } from '@/utils/mercado/favoritos'
import { useSesion } from '@/utils/useSesion'

const props = defineProps<{ producto: { id: number; name: string }; conTexto?: boolean }>()
const emit = defineEmits<{ (e: 'cambio', guardado: boolean): void }>()
const CORAZON = 'M12 20.5C5.4 15.9 2.8 12.4 2.8 8.7a4.9 4.9 0 0 1 9.2-2.4 4.9 4.9 0 0 1 9.2 2.4c0 3.7-2.6 7.2-9.2 11.8z'
const boton = ref<HTMLElement | null>(null)
const guardado = computed(() => favoritos.tiene(props.producto.id))
const router = useRouter()
const sesion = useSesion()

async function tocar() {
  if (!sesion.autenticado) return void router.push('/login')
  const antes = guardado.value
  const svg = boton.value?.querySelector('svg')
  if (svg) animar(svg, [{ transform: 'scale(0.5)' }, { transform: 'scale(1.35) rotate(-10deg)', offset: 0.45 }, { transform: 'none' }], { duration: 420 })
  if (!antes) estallar(boton.value, { stickers: Array(4).fill('corazon') as never[], fuerza: 0.6, papelitos: false })
  const quedo = await favoritos.alternar(props.producto.id)
  if (quedo !== antes) emit('cambio', quedo)
}
</script>

<style scoped>
.corazon { display: inline-grid; place-items: center; grid-auto-flow: column; gap: 8px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta); cursor: pointer; -webkit-tap-highlight-color: transparent; }
.corazon svg { width: 36px; height: 36px; padding: 7px; overflow: visible; border-radius: 50%; background: rgba(255, 255, 255, 0.94); box-shadow: 0 2px 8px rgba(11, 6, 28, 0.2); }
.corazon path { fill: transparent; stroke: #172033; stroke-width: 2.1; stroke-linejoin: round; transition: fill 160ms ease, stroke 160ms ease; }
.es-suyo path { fill: #ff3d6e; stroke: #ff3d6e; }
.con-texto { width: auto; padding: 0 18px 0 8px; border: 1.5px solid var(--lau-linea-fuerte); font-weight: 650; } .con-texto svg { box-shadow: none; background: none; } .con-texto:not(.es-suyo) path { stroke: currentColor; }
</style>
