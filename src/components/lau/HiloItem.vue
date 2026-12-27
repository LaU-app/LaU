<template>
  <article ref="tarjeta" class="hilo" :data-caja="`hilo-${post.id}`" :data-hilo="post.id" :data-tipo="post.tipo" @click="abrirDesdeFondo">
    <p v-if="post.motivo" class="hilo__motivo"><ion-icon :icon="iconoMotivo" aria-hidden="true" />{{ post.motivo.texto }}</p>
    <header class="hilo__autor">
      <router-link :to="rutaPerfil(post.user)" class="hilo__persona" @click.stop="recordarAvatar($event.currentTarget, post.user?.username)">
        <Retrato :user="post.user" :lado="40" />
        <strong>{{ post.user?.name || 'Estudiante' }}</strong>
      </router-link>
      <span class="hilo__datos"><span v-if="post.materia" class="hilo__materia">{{ post.materia }}</span><time :datetime="post.created_at" :title="fechaLarga(post.created_at)">{{ hace(post.created_at) }}</time><span v-if="post.visibility === 'followers'" class="hilo__privado"><ion-icon :icon="lockClosedOutline" aria-hidden="true" />Seguidores</span></span>
    </header>

    <router-link class="hilo__cuerpo" :to="`/tabs/post/${post.id}`" @click.stop="abrir">
      <h2 v-if="partes.titulo">{{ partes.titulo }}</h2>
      <p v-if="partes.extracto" :class="{ 'es-principal': !partes.titulo }">{{ partes.extracto }}</p>
    </router-link>

    <AdjuntoHilo v-if="post.tipo !== 'texto'" :post="post" class="hilo__adjunto" />

    <slot name="conversacion"><router-link v-if="post.respuesta_destacada" class="hilo__respuesta" :to="`/tabs/post/${post.id}?respuesta=${post.respuesta_destacada.id}`" @click.stop="abrir">
      <Retrato :user="post.respuesta_destacada.user" :lado="28" />
      <span><b>{{ post.respuesta_destacada.user?.name }}</b> {{ post.respuesta_destacada.comentario }}</span>
      <em>Le sirvió a {{ post.respuesta_destacada.utilidades_count }}</em>
    </router-link></slot>

    <footer class="hilo__acciones">
      <AccionUtil :contenido="post" clase="hilo" />
      <router-link class="hilo__accion" :to="`/tabs/post/${post.id}?responder=1`" @click.stop="abrir">
        <ion-icon :icon="chatbubbleOutline" aria-hidden="true" /><NumeroVivo v-if="post.comentarios_count" :valor="post.comentarios_count" /><span class="hilo__palabra">{{ post.comentarios_count ? (post.comentarios_count === 1 ? 'respuesta' : 'respuestas') : 'Responder' }}</span>
      </router-link>
      <span class="hilo__fin">
        <button v-if="sesion.autenticado" type="button" class="lau-icono" :aria-pressed="Boolean(post.user_guardo)" :aria-label="post.user_guardo ? 'Guardado. Quitar de guardados' : 'Guardar hilo'" @click.stop="guardar"><ion-icon :icon="post.user_guardo ? bookmark : bookmarkOutline" aria-hidden="true" /></button>
        <button type="button" class="lau-icono" aria-label="Compartir hilo" @click.stop="compartirHilo(post)"><ion-icon :icon="arrowRedoOutline" aria-hidden="true" /></button>
      </span>
    </footer>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { arrowRedoOutline, bookmark, bookmarkOutline, chatbubbleEllipsesOutline, chatbubbleOutline, helpCircleOutline, lockClosedOutline, pricetagOutline, sparklesOutline } from 'ionicons/icons'
import AccionUtil from './AccionUtil.vue'
import AdjuntoHilo from './AdjuntoHilo.vue'
import NumeroVivo from './NumeroVivo.vue'
import Retrato from './Retrato.vue'
import { encabezado, fechaLarga, hace } from '@/utils/formato'
import { rutaPerfil } from '@/utils/usuario'
import { recordarAvatar, recordarCaja } from '@/utils/movimiento'
import { alternarGuardado } from '@/utils/useUtilidad'
import { avisar } from '@/utils/useAvisos'
import { compartirHilo } from '@/utils/compartir'
import { useSesion } from '@/utils/useSesion'

const props = defineProps({ post: { type: Object, required: true } })
const emit = defineEmits(['abrir'])
const tarjeta = ref(null)
function abrir() {
  recordarCaja(tarjeta.value, `hilo-${props.post.id}`) // la pantalla del hilo nace de esta tarjeta
  emit('abrir', props.post)
}
const router = useRouter()
const sesion = useSesion()
const partes = computed(() => encabezado(props.post))
const iconoMotivo = computed(() => ({ respondida: chatbubbleEllipsesOutline, sin_respuesta: helpCircleOutline, interes: pricetagOutline }[props.post.motivo?.tipo] ?? sparklesOutline))

async function guardar() {
  const { ok, error, guardado } = await alternarGuardado(props.post)
  if (!ok) avisar(error.message, { error: true })
  else if (guardado) avisar('Guardado. Solo vos lo ves, en tu perfil.')
}

// Atajo para puntero: tocar el fondo abre el hilo. El enlace del título es el camino accesible.
function abrirDesdeFondo(e) {
  if (e.target.closest('a, button') || window.getSelection()?.toString()) return
  abrir()
  router.push(`/tabs/post/${props.post.id}`)
}
</script>

<style scoped>
.hilo { padding: 16px 16px 8px; background: var(--lau-superficie); cursor: pointer; }
.hilo + .hilo { border-top: 1px solid var(--lau-linea); }
.hilo__motivo { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; font-size: 0.875rem; color: var(--lau-tinta-2); }
.hilo__motivo ion-icon { flex: none; font-size: 1rem; color: var(--lau-accion); }
.hilo__autor { display: grid; grid-template-columns: minmax(0, 1fr); margin-bottom: 8px; }
.hilo__persona { display: flex; align-items: center; gap: 10px; min-height: 44px; width: fit-content; max-width: 100%; color: var(--lau-tinta); text-decoration: none; grid-area: 1 / 1; padding-bottom: 20px; margin-bottom: -20px; }
.hilo__persona strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.3; }
.hilo__persona { align-items: flex-start; }
.hilo__datos { grid-area: 1 / 1; align-self: end; margin: 21px 0 0 50px; display: flex; flex-wrap: wrap; align-items: center; column-gap: 8px; width: fit-content; pointer-events: none; font-size: 0.875rem; line-height: 1.4; color: var(--lau-tinta-3); }
.hilo__datos > * + *::before { content: '·'; margin-right: 8px; }
.hilo__materia { color: var(--lau-accion); font-weight: 650; }
.hilo__privado ion-icon { vertical-align: -2px; margin-right: 3px; }
.hilo__cuerpo { display: block; color: var(--lau-tinta); text-decoration: none; }
.hilo__cuerpo h2 { font-size: 1.1875rem; line-height: 1.28; overflow-wrap: anywhere; }
.hilo__cuerpo p { margin: 4px 0 0; color: var(--lau-tinta-2); white-space: pre-line; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.hilo__cuerpo p.es-principal { color: var(--lau-tinta); font-size: 1.0625rem; -webkit-line-clamp: 6; }
.hilo__adjunto { margin-top: 12px; }
.hilo__respuesta { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 2px 10px; margin-top: 12px; padding: 4px 0 4px 12px; border-left: 3px solid var(--lau-util); color: var(--lau-tinta-2); text-decoration: none; }
.hilo__respuesta > span:not(.retrato) { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.hilo__respuesta b { color: var(--lau-tinta); font-weight: 650; }
.hilo__respuesta em { grid-column: 2; font-style: normal; font-size: 0.875rem; font-weight: 600; color: var(--lau-util); }
.hilo__acciones { display: flex; align-items: center; gap: 4px; margin-top: 8px; }
.hilo__accion { display: inline-flex; align-items: center; gap: 5px; min-width: 44px; min-height: 44px; padding: 0 10px; border-radius: 999px; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; text-decoration: none; }
.hilo__accion ion-icon { font-size: 1.25rem; }
.hilo__fin { display: flex; margin-left: auto; margin-right: -8px; }
.hilo__fin .lau-icono { font-size: 1.3125rem; }
.hilo__fin [aria-pressed='true'] { color: var(--lau-accion); }
@media (max-width: 479px) { .hilo__palabra { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
@media (min-width: 768px) { .hilo { padding: 20px 24px 10px; } .hilo:first-child { border-radius: var(--lau-r-2) var(--lau-r-2) 0 0; } .hilo:last-child { border-radius: 0 0 var(--lau-r-2) var(--lau-r-2); } }
@media (hover: hover) { .hilo__cuerpo:hover h2 { color: var(--lau-accion); } .hilo__persona:hover strong { text-decoration: underline; text-underline-offset: 3px; } .hilo__accion:hover { background: var(--lau-superficie-2); color: var(--lau-tinta); } }
</style>
