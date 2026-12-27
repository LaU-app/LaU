<template>
  <li class="respuesta" :class="{ 'es-anidada': nivel > 0, 'es-foco': destacada === comentario.id }" :data-respuesta="comentario.id">
    <div class="respuesta__fila">
      <div class="respuesta__riel">
        <router-link :to="rutaPerfil(comentario.user)" :aria-label="`Perfil de ${comentario.user?.name}`" @click="recordarAvatar($event.currentTarget, comentario.user?.username)"><Retrato :user="comentario.user" :lado="nivel ? 32 : 40" /></router-link>
        <button v-if="hijos.length && abierta" type="button" class="respuesta__linea" :aria-label="`Plegar ${plural(total, 'respuesta', 'respuestas')} a ${comentario.user?.name}`" @click="abierta = false" />
      </div>
      <div class="respuesta__contenido">
        <p class="respuesta__autor">
          <router-link :to="rutaPerfil(comentario.user)" @click="recordarAvatar($event.currentTarget.closest('.respuesta__fila').querySelector('.respuesta__riel'), comentario.user?.username)">{{ comentario.user?.name || 'Estudiante' }}</router-link>
          <span v-if="comentario.user?.id === autorHilo" class="respuesta__marca">Preguntó</span>
          <time :datetime="comentario.created_at" :title="fechaLarga(comentario.created_at)">{{ hace(comentario.created_at) }}</time>
        </p>
        <p class="respuesta__texto"><MentionTextRenderer :text="comentario.comentario || ''" /></p>
        <img v-if="comentario.gif_url" class="respuesta__gif" :src="comentario.gif_url" alt="GIF de la respuesta" loading="lazy" />
        <p v-if="comentario.estado === 'error'" class="lau-error" role="alert">No se envió. <button type="button" class="respuesta__accion" @click="$emit('reintentar', comentario)">Reintentar</button><button type="button" class="respuesta__accion" @click="$emit('descartar', comentario)">Descartar</button></p>
        <p v-else-if="comentario.estado === 'enviando'" class="respuesta__estado" role="status">Enviando…</p>
        <div v-else class="respuesta__acciones">
          <AccionUtil :contenido="comentario" clase="respuesta" />
          <button v-if="nivel < 5" type="button" class="respuesta__accion" @click="$emit('responder', comentario)">Responder</button>
          <button v-if="comentario.user?.id === sesion.user?.id" type="button" class="respuesta__accion" @click="$emit('borrar', comentario)">Borrar</button>
        </div>
        <button v-if="hijos.length && !abierta" type="button" class="respuesta__accion respuesta__mas" @click="abierta = true"><ion-icon :icon="chevronDown" aria-hidden="true" />Ver {{ plural(total, 'respuesta', 'respuestas') }}</button>
      </div>
    </div>
    <ol v-if="hijos.length && abierta" class="respuesta__hijos" :class="{ 'sin-sangria': nivel >= 3 }">
      <RespuestaItem v-for="hijo in hijos" :key="hijo.id" :comentario="hijo" :nivel="nivel + 1" :autor-hilo="autorHilo" :destacada="destacada"
        @responder="$emit('responder', $event)" @borrar="$emit('borrar', $event)" @reintentar="$emit('reintentar', $event)" @descartar="$emit('descartar', $event)" />
    </ol>
  </li>
</template>

<script setup>
import { computed, ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { chevronDown } from 'ionicons/icons'
import AccionUtil from './AccionUtil.vue'
import Retrato from './Retrato.vue'
import MentionTextRenderer from '@/components/MentionTextRenderer.vue'
import { fechaLarga, hace, plural } from '@/utils/formato'
import { rutaPerfil } from '@/utils/usuario'
import { recordarAvatar } from '@/utils/movimiento'
import { useSesion } from '@/utils/useSesion'

const props = defineProps({ comentario: { type: Object, required: true }, nivel: { type: Number, default: 0 }, autorHilo: { type: Number, default: null }, destacada: { type: Number, default: null } })
defineEmits(['responder', 'borrar', 'reintentar', 'descartar'])
const sesion = useSesion()
const hijos = computed(() => props.comentario.children ?? [])
const contar = (lista) => lista.reduce((n, c) => n + 1 + contar(c.children ?? []), 0)
const total = computed(() => contar(hijos.value))
const abierta = ref(true)
</script>

<style scoped>
.respuesta { list-style: none; padding-top: 16px; }
.respuesta__fila { display: flex; gap: 12px; }
.respuesta__riel { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: none; width: 40px; }
.es-anidada .respuesta__riel { width: 32px; }
.respuesta__riel a { display: block; border-radius: 32%; }
/* Línea de conversación: también es el botón para plegar la rama */
.respuesta__linea { flex: 1; width: 24px; min-height: 24px; padding: 0; border: 0; background: linear-gradient(var(--lau-linea), var(--lau-linea)) center / 2px 100% no-repeat; cursor: pointer; }
.respuesta__contenido { flex: 1; min-width: 0; }
.respuesta__autor { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; margin: 0; font-size: 0.9375rem; color: var(--lau-tinta-3); }
.respuesta__autor a { padding: 6px 0; margin: -6px 0; color: var(--lau-tinta); font-weight: 650; text-decoration: none; overflow-wrap: anywhere; }
.respuesta__marca { padding: 0 8px; border-radius: 6px; background: var(--lau-accion-suave); color: var(--lau-accion); font-size: 0.8125rem; font-weight: 650; }
.respuesta__texto { margin: 3px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
.respuesta__gif { max-width: min(240px, 100%); margin-top: 8px; border-radius: var(--lau-r-1); }
.respuesta__estado { margin: 6px 0; color: var(--lau-tinta-3); font-size: 0.9375rem; }
.respuesta__acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 6px; }
.respuesta__accion { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 10px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; cursor: pointer; }
.respuesta__mas { color: var(--lau-accion); margin-left: -10px; }
.respuesta__hijos { margin: 0; padding: 0 0 0 26px; }
.respuesta__hijos.sin-sangria { padding-left: 0; }
.es-foco > .respuesta__fila { margin: -8px; padding: 8px; border-radius: var(--lau-r-2); background: var(--lau-util-suave); }
@media (min-width: 768px) { .respuesta__hijos:not(.sin-sangria) { padding-left: 44px; } }
@media (hover: hover) { .respuesta__linea:hover { background-image: linear-gradient(var(--lau-accion), var(--lau-accion)); } .respuesta__accion:hover { background: var(--lau-superficie-2); color: var(--lau-tinta); } }
</style>
