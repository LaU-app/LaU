<template>
  <!-- Una frase por bloque. Con «semilla» es siempre la misma para ese bloque; al tocarla, sale otra -->
  <Transition name="es-cambio" mode="out-in">
    <button :key="frase.quote" type="button" class="frase" :class="{ 'es-larga': frase.quote.length > 96 }" @click="frase = pickStudyQuote(frase.quote)">
      <span class="frase__texto">«{{ frase.quote }}»</span><cite>{{ frase.author }}</cite><span class="solo-lector">Tocá para ver otra frase</span>
    </button>
  </Transition>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue'
import { pickStudyQuote, quoteFor } from '@/utils/studyQuotes'

const props = defineProps<{ semilla?: string }>()
const elegir = () => (props.semilla ? quoteFor(props.semilla) : pickStudyQuote())
const frase = ref(elegir())
watch(() => props.semilla, () => { frase.value = elegir() })
</script>
<style scoped>
.frase { display: grid; gap: 5px; justify-items: center; justify-self: center; width: 100%; max-width: 420px; padding: 4px 10px; border: 0; border-radius: 16px; background: none; color: var(--lau-tinta); text-align: center; }
.frase__texto { font-family: var(--lau-titular); font-weight: 600; font-size: 1.1875rem; line-height: 1.3; text-wrap: balance; }
.es-larga .frase__texto { font-size: 1.0625rem; }
.frase cite { font-style: normal; font-size: 0.9375rem; color: var(--lau-tinta-2); }
@media (max-height: 720px) and (max-width: 767px) { .frase__texto { font-size: 1rem; } .es-larga .frase__texto { font-size: 0.9375rem; } }
@media (min-width: 1000px) { .frase { max-width: 560px; } .frase__texto { font-size: 1.375rem; } }
</style>
