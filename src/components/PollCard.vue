<template>
  <article class="encuesta" :data-encuesta="poll.id">
    <header class="encuesta__autor">
      <router-link :to="rutaPerfil(poll.user)"><Retrato :user="poll.user" :lado="40" /><strong>{{ poll.user?.name }}</strong></router-link>
      <span><b>Encuesta</b> · {{ poll.is_closed ? 'Cerrada' : poll.time_remaining }}</span>
      <button v-if="propia" type="button" class="lau-icono" aria-label="Borrar encuesta" @click="confirmar"><ion-icon :icon="trashOutline" aria-hidden="true" /></button>
    </header>
    <h2 :id="`encuesta-${poll.id}`">{{ poll.question }}</h2>
    <ul :aria-labelledby="`encuesta-${poll.id}`">
      <li v-for="opcion in poll.options" :key="opcion.id">
        <button v-if="puedeVotar" type="button" class="opcion" :disabled="enviando" @click="votar(opcion.id, $event)">{{ opcion.text }}</button>
        <div v-else class="opcion opcion--resultado"><span class="opcion__barra" :style="{ transform: `scaleX(${opcion.percentage / 100})` }" /><span>{{ opcion.text }}</span><b><NumeroVivo :valor="Math.round(opcion.percentage)" /> %</b></div>
      </li>
    </ul>
    <p class="encuesta__pie">{{ plural(total, 'voto', 'votos') }}<template v-if="poll.user_has_voted"> · Ya votaste</template><template v-else-if="!sesion.autenticado"> · <router-link to="/login">Entrá para votar</router-link></template></p>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { IonIcon, alertController } from '@ionic/vue'
import { trashOutline } from 'ionicons/icons'
import NumeroVivo from './lau/NumeroVivo.vue'
import Retrato from './lau/Retrato.vue'
import { estallar } from '@/utils/particulas'
import { rutaPerfil } from '@/utils/usuario'
import { plural } from '@/utils/formato'
import { useSesion } from '@/utils/useSesion'

const props = defineProps({ poll: { type: Object, required: true } })
const emit = defineEmits(['vote', 'delete'])
const sesion = useSesion()
const enviando = ref(false)
const propia = computed(() => sesion.user?.id === props.poll.user_id)
const puedeVotar = computed(() => sesion.autenticado && !props.poll.is_closed && !props.poll.user_has_voted)
const total = computed(() => (props.poll.options ?? []).reduce((n, o) => n + (o.vote_count || 0), 0))

function votar(optionId, e) {
  if (enviando.value) return
  estallar(e.currentTarget, { stickers: ['estrella', 'rayo'], cantidad: 16 })
  enviando.value = true
  emit('vote', { pollId: props.poll.id, optionId, listo: () => (enviando.value = false) })
}
async function confirmar() {
  const alerta = await alertController.create({ header: '¿Borrar esta encuesta?', message: 'También se borran los votos. No se puede deshacer.', buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Borrar', role: 'destructive', handler: () => emit('delete', props.poll.id) }] })
  await alerta.present()
}
</script>

<style scoped>
.encuesta { padding: 16px; background: var(--lau-superficie); border-top: 1px solid var(--lau-linea); }
.encuesta__autor { display: flex; align-items: center; flex-wrap: wrap; gap: 0 10px; font-size: 0.875rem; color: var(--lau-tinta-3); }
.encuesta__autor a { display: flex; align-items: center; gap: 10px; min-height: 44px; color: var(--lau-tinta); text-decoration: none; font-size: 1rem; line-height: 1.3; }
.encuesta__autor b { color: var(--lau-encuesta-texto); font-weight: 650; }
.encuesta__autor .lau-icono { margin-left: auto; font-size: 1.25rem; }
h2 { margin: 8px 0 12px; font-size: 1.1875rem; }
ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.opcion { position: relative; display: flex; justify-content: space-between; gap: 12px; width: 100%; min-height: 48px; align-items: center; padding: 10px 16px; border: 1.5px solid var(--lau-encuesta); border-radius: var(--lau-r-2); background: transparent; color: var(--lau-tinta); font-weight: 600; text-align: left; cursor: pointer; overflow: hidden; }
.opcion--resultado { border-color: var(--lau-linea); cursor: default; }
.opcion > * { position: relative; }
.opcion__barra { position: absolute; inset: 0; background: var(--lau-encuesta-suave); transform-origin: 0 50%; animation: crece 720ms var(--lau-asiento) backwards; }
li:nth-child(2) .opcion__barra { animation-delay: 70ms; } li:nth-child(3) .opcion__barra { animation-delay: 140ms; } li:nth-child(4) .opcion__barra { animation-delay: 210ms; } li:nth-child(5) .opcion__barra { animation-delay: 280ms; }
@keyframes crece { from { transform: scaleX(0); } }
button.opcion { transition: transform var(--lau-t-toque) var(--lau-curva); } button.opcion:active { transform: scale(0.97); }
.encuesta__pie { margin: 10px 0 0; font-size: 0.9375rem; color: var(--lau-tinta-2); }
.encuesta__pie a { color: var(--lau-accion); }
@media (min-width: 768px) { .encuesta { padding: 20px 24px; } }
@media (hover: hover) { button.opcion:hover { background: var(--lau-encuesta-suave); } }
</style>
