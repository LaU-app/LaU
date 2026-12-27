<template>
  <!-- Lugar y hora del encuentro: se usa al apartar y para cambiarlo después -->
  <div class="encuentro">
    <label class="encuentro__campo"><span>¿Dónde?</span><input class="lau-entrada" :value="lugar" maxlength="160" placeholder="Un punto dentro del campus" :disabled="ocupado" @input="$emit('update:lugar', ($event.target as HTMLInputElement).value)" /></label>
    <div class="encuentro__ideas" role="group" aria-label="Lugares sugeridos"><button v-for="s in ideas" :key="s" type="button" class="lau-chip" :aria-pressed="lugar === s" :disabled="ocupado" @click="$emit('update:lugar', lugar === s ? '' : s)">{{ s }}</button></div>
    <label class="encuentro__campo"><span>¿Cuándo?</span><input class="lau-entrada" type="datetime-local" :value="hora" :min="minimo" :disabled="ocupado" @input="$emit('update:hora', ($event.target as HTMLInputElement).value)" /></label>
    <p v-if="pasado" class="lau-error" role="alert">Esa hora ya pasó.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { paraCampo } from '@/utils/mercado/textos'

const props = defineProps<{ lugar: string; hora: string; sugeridos?: (string | null | undefined)[]; ocupado?: boolean }>()
defineEmits<{ (e: 'update:lugar', v: string): void; (e: 'update:hora', v: string): void }>()
const ideas = computed(() => [...new Set([...(props.sugeridos ?? []), 'Biblioteca central', 'Cafetería', 'Entrada principal'].map((s) => s?.trim()).filter((s): s is string => Boolean(s)))].slice(0, 5))
const minimo = paraCampo(new Date(Date.now() + 5 * 60000).toISOString())
const pasado = computed(() => Boolean(props.hora) && new Date(props.hora).getTime() <= Date.now())
</script>

<style scoped>
.encuentro { display: grid; gap: 12px; min-width: 0; }
.encuentro__campo { display: block; min-width: 0; } .encuentro__campo span { display: block; margin-bottom: 6px; font-family: var(--lau-titular); font-weight: 650; font-size: 1.0625rem; }
.encuentro__campo input { min-width: 0; max-width: 100%; }
.encuentro__ideas { display: flex; flex-wrap: wrap; gap: 8px; } .encuentro__ideas .lau-chip { max-width: 100%; text-align: left; }
.encuentro .lau-error { margin: 0; }
</style>
