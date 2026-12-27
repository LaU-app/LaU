<template>
  <li class="aviso" :class="{ 'es-nuevo': !notification.read_at }">
    <button type="button" class="aviso__abrir" @click="$emit('abrir', notification)">
      <span class="aviso__foto"><Retrato :user="notification.from_user_data" :lado="44" /><span :class="`es-${notification.type}`"><ion-icon :icon="icono" aria-hidden="true" /></span></span>
      <span class="aviso__datos"><span v-if="!notification.read_at" class="solo-lector">Sin leer. </span><span><strong>{{ notification.from_user_data?.name || 'Alguien' }}</strong> {{ textoDeAviso(notification) }}</span>
        <q v-if="notification.data?.comment_preview">{{ notification.data.comment_preview }}</q><small v-else-if="notification.post_data?.titulo">{{ notification.post_data.titulo }}</small>
        <time :datetime="notification.created_at">{{ hace(notification.created_at) }}</time></span>
    </button>
    <button type="button" class="lau-icono" :aria-label="`Borrar aviso de ${notification.from_user_data?.name || 'alguien'}`" @click="$emit('borrar', notification)"><ion-icon :icon="close" aria-hidden="true" /></button>
  </li>
</template>

<script setup>
import { computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { at, chatbubble, checkmark, close, heart, people, person } from 'ionicons/icons'
import Retrato from './lau/Retrato.vue'
import { textoDeAviso } from '@/utils/avisos'
import { hace } from '@/utils/formato'

const props = defineProps({ notification: { type: Object, required: true } })
defineEmits(['abrir', 'borrar'])
const icono = computed(() => ({ follow: person, like: heart, mention: at, utilidad: checkmark, mesa: people })[props.notification.type] ?? chatbubble)
</script>

<style scoped>
.aviso { display: flex; align-items: center; padding-right: 8px; }
.aviso + .aviso { border-top: 1px solid var(--lau-linea); }
.aviso.es-nuevo { background: var(--lau-accion-suave); }
.aviso__abrir { display: flex; gap: 14px; flex: 1; min-width: 0; padding: 14px 4px 14px 16px; border: 0; background: none; color: var(--lau-tinta); text-align: left; line-height: 1.4; cursor: pointer; }
.aviso__abrir:focus-visible { outline-offset: -3px; }
.aviso__foto { position: relative; flex: none; height: 44px; }
.aviso__foto > span:last-child { position: absolute; right: -5px; bottom: -5px; display: grid; place-items: center; width: 22px; height: 22px; border: 2px solid var(--lau-superficie); border-radius: 50%; background: var(--lau-accion); color: var(--lau-sobre-accion); font-size: 0.75rem; }
.aviso__foto .es-utilidad { background: var(--lau-util); color: var(--lau-util-suave); }
.aviso__foto .es-like { background: var(--lau-peligro); color: var(--lau-sobre-peligro); }
.aviso__datos { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
q, small { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 1rem; color: var(--lau-tinta-2); quotes: '«' '»'; }
time { font-size: 0.875rem; color: var(--lau-tinta-3); }
.aviso .lau-icono { font-size: 1.25rem; color: var(--lau-tinta-3); }
</style>
