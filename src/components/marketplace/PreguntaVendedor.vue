<template>
  <!-- Quien vende, asomándose de su placa, y las preguntas de siempre listas para mandar -->
  <section class="pregunta" :style="{ '--fondo': puesto.color, '--tinta': puesto.tinta }" aria-labelledby="pregunta-titulo">
    <router-link class="pregunta__quien" :to="`/tabs/perfil/${producto.user?.username}`" :aria-label="`Ver el perfil de ${producto.user?.name}`"><RetratoFicha :persona="producto.user" amplio /></router-link>
    <div class="pregunta__cuerpo">
      <h2 id="pregunta-titulo">{{ enviado ? `Le llegó a ${nombre}` : `Preguntale a ${nombre}` }}</h2>
      <p>{{ enviado ? 'Te contesta en el chat, con este producto citado.' : 'Tocá una y se manda por el chat de LaU.' }}</p>
      <Transition name="globo" mode="out-in">
        <div v-if="enviado" key="listo" class="pregunta__globos"><span class="globo es-tuyo" role="status">{{ enviado }}</span><button type="button" class="globo es-chat" @click="$emit('chat')"><ion-icon :icon="chatbubbles" aria-hidden="true" />Ver el chat</button></div>
        <div v-else key="elegir" class="pregunta__globos">
          <button v-for="p in PREGUNTAS" :key="p" type="button" class="globo" :disabled="Boolean(mandando)" :aria-busy="mandando === p" @click="mandar(p)">{{ p }}</button>
          <button type="button" class="globo es-chat" @click="$emit('escribir')"><ion-icon :icon="createOutline" aria-hidden="true" />Escribir otra cosa</button>
        </div>
      </Transition>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { chatbubbles, createOutline } from 'ionicons/icons'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import { preguntar } from '@/utils/mercado/acciones'
import { puestoDe } from '@/utils/mercado/piezas'
import { nombreCorto } from '@/utils/mercado/textos'
import { avisar } from '@/utils/useAvisos'
import type { Product } from '@/types/marketplace'

const props = defineProps<{ producto: Product }>()
defineEmits<{ (e: 'chat'): void; (e: 'escribir'): void }>()
const nombre = computed(() => nombreCorto(props.producto.user?.name))
const puesto = computed(() => puestoDe(props.producto.category))
const PREGUNTAS = computed(() => ['¿Sigue disponible?', '¿Cuándo podemos vernos?', props.producto.category?.slug === 'servicios' ? '¿Qué horarios tenés?' : '¿Se puede hablar el precio?'])
const mandando = ref('')
const enviado = ref('')
watch(() => props.producto.id, () => { enviado.value = '' })
async function mandar(texto: string) {
  if (mandando.value) return
  mandando.value = texto
  try {
    await preguntar(props.producto, texto)
    enviado.value = texto
  } catch { avisar('No salió el mensaje. Probá de nuevo.', { error: true }) } finally { mandando.value = '' }
}
</script>

<style scoped>
.pregunta { position: relative; z-index: 0; margin-top: 112px; padding: 20px 18px 18px; border-radius: 28px; color: var(--tinta); }
/* Asoma la cabeza por encima de la placa, que le tapa los hombros */
.pregunta::before { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--fondo); }
.pregunta__quien { position: absolute; right: 46px; top: -116px; z-index: -2; width: 128px; height: 150px; transition: transform 420ms var(--lau-asiento); }
.pregunta__quien > * { display: block; width: 100%; }
.pregunta h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; line-height: 1.08; letter-spacing: 0; overflow-wrap: anywhere; }
.pregunta p { margin: 6px 0 0; font-size: 0.9375rem; line-height: 1.32; }
.pregunta__globos { position: relative; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.globo { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 16px; border: 0; border-radius: 22px 22px 22px 6px; background: #fff; color: #172033; font-weight: 650; text-align: left; cursor: pointer; transition: transform 240ms var(--lau-asiento); }
.globo:active { transform: scale(0.94) rotate(-1.5deg); } .globo:disabled { opacity: 0.7; } .globo[aria-busy='true'] { opacity: 1; animation: globo-manda 700ms ease-in-out infinite alternate; }
@keyframes globo-manda { to { transform: translateY(-5px) rotate(-1.5deg); } }
.globo.es-tuyo { border-radius: 22px 22px 6px 22px; cursor: default; } .globo.es-chat { background: none; border: 2px solid currentColor; border-radius: 999px; color: inherit; }
.globo ion-icon { font-size: 1.25rem; }
.globo-enter-active { transition: transform 420ms var(--lau-asiento), opacity 160ms ease; } .globo-leave-active { transition: transform 160ms ease, opacity 120ms ease; }
.globo-enter-from { opacity: 0; transform: translateY(26px) scale(0.86); } .globo-leave-to { opacity: 0; transform: translateX(40px); }
@media (hover: hover) { .pregunta__quien:hover { transform: translateY(-10px); } .globo:not(:disabled, .es-tuyo):hover { transform: translateY(-3px) rotate(-1deg); } }
@media (prefers-reduced-motion: reduce) { .globo[aria-busy='true'] { animation: none; } }
</style>
