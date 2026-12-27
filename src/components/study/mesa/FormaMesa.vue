<template>
  <!-- Abrir una mesa, o cambiarle el nombre y el ritmo -->
  <form class="forma" @submit.prevent="$emit('listo', { ...datos, nombre: datos.nombre.trim() })">
    <label class="forma__campo"><span>¿Cómo se llama la mesa?</span><input v-model="datos.nombre" class="lau-entrada" type="text" maxlength="40" minlength="2" required autocomplete="off" placeholder="Parcial de Cálculo" /></label>
    <fieldset v-if="conRitmo" class="forma__ritmo"><legend>Ritmo</legend>
      <button v-for="r in RITMOS" :key="r.id" type="button" role="radio" :aria-checked="elegido === r.id" @click="Object.assign(datos, r.datos)"><b>{{ r.datos.enfoque_min }}<small>min</small></b><span>{{ r.texto }}</span><small>{{ r.datos.corto_min }} de descanso</small></button>
    </fieldset>
    <label class="es-llave"><span><b>Que la vean mis amigos</b><small>Aparece en su Enfoque y pueden sentarse. Si no, solo se entra con el enlace.</small></span><input v-model="datos.visible" type="checkbox" role="switch" /><i aria-hidden="true" /></label>
    <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
    <button class="lau-boton lau-boton--primario forma__ir" :disabled="ocupado">{{ ocupado ? 'Un momento…' : boton }}</button>
  </form>
</template>
<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { DatosAbrir } from '@/types/mesa'

const props = defineProps<{ inicial: DatosAbrir; boton: string; conRitmo: boolean; ocupado: boolean; error: string }>()
defineEmits<{ (e: 'listo', datos: DatosAbrir): void }>()
const RITMOS = [
  { id: 'clasico', texto: 'Clásico', datos: { enfoque_min: 25, corto_min: 5, largo_min: 15, ciclos: 4 } },
  { id: 'profundo', texto: 'A fondo', datos: { enfoque_min: 50, corto_min: 10, largo_min: 20, ciclos: 2 } },
  { id: 'corto', texto: 'De a poco', datos: { enfoque_min: 15, corto_min: 3, largo_min: 10, ciclos: 4 } },
]
const datos = reactive<DatosAbrir>({ ...props.inicial })
const elegido = computed(() => RITMOS.find((r) => Object.entries(r.datos).every(([k, v]) => datos[k as keyof DatosAbrir] === v))?.id)
</script>
<style scoped>
.forma { display: grid; gap: 18px; }
.forma__campo { display: grid; gap: 6px; } .forma__campo span, .forma legend { font-family: var(--lau-titular); font-weight: 700; font-size: 1.0625rem; }
.forma__ritmo { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0; padding: 0; border: 0; } .forma legend { padding: 0; margin-bottom: 8px; }
.forma__ritmo button { display: grid; justify-items: center; gap: 1px; padding: 12px 4px 13px; border: 2px solid transparent; border-radius: 20px; background: var(--lau-superficie-2); transition: transform 200ms var(--lau-asiento), background-color 200ms ease; }
.forma__ritmo button:active { transform: scale(0.95); }
.forma__ritmo button[aria-checked='true'] { background: var(--lau-tinta); color: var(--lau-papel); }
.forma__ritmo b { font: 800 1.875rem/1.05 'Reloj LaU', var(--lau-titular); } .forma__ritmo b small { margin-left: 3px; font: 600 0.8125rem var(--lau-texto); }
.forma__ritmo span { font-weight: 650; } .forma__ritmo > button > small { font-size: 0.8125rem; opacity: 0.86; text-align: center; }
.forma__ir { min-height: 54px; font-size: 1.125rem; }
</style>
