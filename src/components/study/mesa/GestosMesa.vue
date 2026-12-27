<template>
  <!-- Mandar algo: a toda la mesa o, tocando a alguien, solo a esa persona. En el bloque se está en silencio: sin frases -->
  <div class="gestos" role="group" :aria-label="para ? `Mandarle algo a ${para}` : 'Mandar algo a la mesa'">
    <p class="gestos__para"><Transition name="es-cambio" mode="out-in"><span :key="para ?? ''">{{ para ? `Para ${para}` : 'Para toda la mesa' }}</span></Transition><button v-if="para" type="button" class="es-enlace" @click="$emit('todos')">Mejor a todos</button></p>
    <div class="gestos__fila"><button v-for="g in GESTOS" :key="g.tipo" type="button" class="gestos__boton" :aria-label="g.texto" :disabled="espera" @click="mandar(g.tipo, $event)"><svg :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker(g.sticker)" /></button></div>
    <div v-if="frases" class="gestos__frases"><button v-for="f in FRASES" :key="f.tipo" type="button" class="es-chip" :disabled="espera" @click="mandar(f.tipo, $event)">{{ f.texto }}</button></div>
  </div>
</template>
<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { FRASES, GESTOS } from '@/utils/mesa/gestos'
import { pulso } from '@/utils/estudio/pantalla'
import { animar } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'

defineProps<{ para: string | null; frases: boolean }>()
const emit = defineEmits<{ (e: 'mandar', tipo: string): void; (e: 'todos'): void }>()
const espera = ref(false)
let reloj: ReturnType<typeof setTimeout> | undefined
function mandar(tipo: string, e: MouseEvent) {
  emit('mandar', tipo)
  pulso()
  animar(e.currentTarget as HTMLElement, [{ transform: 'none' }, { transform: 'scale(0.8)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 340 })
  espera.value = true // un respiro entre uno y otro: es una mesa de estudio
  reloj = setTimeout(() => { espera.value = false }, 700)
}
onBeforeUnmount(() => clearTimeout(reloj))
</script>
<style scoped>
.gestos { display: grid; gap: 10px; }
.gestos__para { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 28px; color: var(--lau-tinta-2); font-weight: 600; }
.gestos__para .es-enlace { min-height: 44px; margin: -8px 0; text-decoration: underline; text-underline-offset: 3px; }
.gestos__fila { display: flex; justify-content: center; gap: 6px; }
.gestos__boton { display: grid; place-items: center; width: 52px; height: 52px; padding: 7px; border: 0; border-radius: 50%; background: var(--lau-superficie-2); transition: transform 200ms var(--lau-asiento); }
.gestos__boton svg { width: 100%; height: 100%; overflow: visible; }
.gestos__frases { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.gestos__frases .es-chip { padding: 0 14px; }
@media (hover: hover) { .gestos__boton:not(:disabled):hover { transform: translateY(-4px) rotate(-6deg); } }
@media (max-width: 359px) { .gestos__fila { gap: 3px; } .gestos__boton { width: 46px; height: 46px; } }
</style>
