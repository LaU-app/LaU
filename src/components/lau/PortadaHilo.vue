<template>
  <div class="tema" :class="{ 'es-larga': titulo.length > 60 }" :style="{ '--vivo': tonoVivo(post.user) }">
    <div ref="dice" class="tema__dice">
      <p class="tema__gente"><span class="caras" aria-hidden="true"><Retrato v-for="p in slide.personas.slice(0, 4)" :key="p.id" :user="p" :lado="28" redondo /></span><span><NumeroVivo :valor="slide.conteos.personas" /> hablando {{ CUANDO[slide.ventana] }}</span></p>
      <router-link class="tema__pregunta hilo__cuerpo" :to="`/tabs/post/${post.id}`" @click="abrir"><h2 :aria-label="titulo"><span v-for="(p, i) in palabras" :key="i" class="palabra" aria-hidden="true"><i>{{ p }}</i>{{ ' ' }}</span></h2></router-link>
      <p v-if="esAmplio && partes.extracto && partes.titulo" class="tema__extracto">{{ partes.extracto }}</p>
    </div>

    <router-link ref="persona" class="tema__persona" :to="rutaPerfil(post.user)" :aria-label="`Perfil de ${post.user?.name}`" @click="recordarAvatar($event.currentTarget, post.user?.username)">
      <i class="tema__fondo" aria-hidden="true" /><span class="tema__recorte"><RetratoFicha :persona="personaActual(post.user)" /></span>
    </router-link>
    <span ref="etiqueta" class="tema__etiqueta" aria-hidden="true">{{ rotulo }}</span>

    <div ref="nota" class="tema__nota" :data-caja="`hilo-${post.id}`">
      <div class="charla" :aria-label="`Respuestas a ${titulo}`" role="group" @pointerenter="pausa = true" @pointerleave="pausa = false">
        <TransitionGroup name="habla">
          <VocesHilo v-for="v in visibles" :key="v.id" class="charla__voz" :post="post" :voces="[v]" :lado="esAmplio ? 40 : 34" @abrir="abrir" />
          <p v-if="escribe" key="escribe" class="charla__escribe" aria-hidden="true"><Retrato :user="escribe.user" :lado="esAmplio ? 40 : 34" /><span><i /><i /><i /></span></p>
        </TransitionGroup>
      </div>
      <footer>
        <AccionUtil :contenido="post" clase="hilo" />
        <router-link class="tema__todas" :to="`/tabs/post/${post.id}`" @click="abrir"><ion-icon :icon="chatbubbleOutline" aria-hidden="true" /><NumeroVivo :valor="post.comentarios_count" /><span>{{ post.comentarios_count === 1 ? 'respuesta' : 'respuestas' }}</span></router-link>
        <router-link class="tema__responder" :to="`/tabs/post/${post.id}?responder=1`" @click="abrir">Sumarme</router-link>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { chatbubbleOutline } from 'ionicons/icons'
import AccionUtil from './AccionUtil.vue'
import NumeroVivo from './NumeroVivo.vue'
import Retrato from './Retrato.vue'
import RetratoFicha from './RetratoFicha.vue'
import VocesHilo from './VocesHilo.vue'
import { encabezado } from '@/utils/formato'
import { RESORTE, animar, movimientoReducido, recordarAvatar, recordarCaja, saltar } from '@/utils/movimiento'
import { rutaPerfil, tonoVivo } from '@/utils/usuario'
import { personaActual, useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'

const props = defineProps({ slide: { type: Object, required: true }, activa: Boolean })
const emit = defineEmits(['abrir'])
const CUANDO = { hoy: 'hoy', semana: 'esta semana', mes: 'este mes' }
const sesion = useSesion()
const { esAmplio } = useTamano()
const post = computed(() => props.slide.hilo)
const partes = computed(() => encabezado(post.value))
const titulo = computed(() => partes.value.titulo || partes.value.extracto)
const palabras = computed(() => titulo.value.split(/\s+/))
const rotulo = computed(() => {
  const mia = post.value.user?.id === sesion.user?.id, nombre = (post.value.user?.name || 'Alguien').split(' ')[0]
  if (post.value.es_pregunta) return mia ? 'Tu pregunta' : `${nombre} pregunta`
  return mia ? 'Tu aporte' : `${nombre} comparte`
})
const dice = ref(null), persona = ref(null), etiqueta = ref(null), nota = ref(null)
function abrir() {
  recordarCaja(nota.value, `hilo-${post.value.id}`)
  emit('abrir')
}

/* La conversación se arma ante tus ojos: alguien escribe, aparece su globo y los demás suben. Una vuelta y queda quieta. */
const cabe = computed(() => (esAmplio.value ? 3 : 2))
const voces = computed(() => props.slide.voces)
const hasta = ref(0)
const escribe = ref(null)
const pausa = ref(false)
const visibles = computed(() => voces.value.slice(Math.max(0, hasta.value - cabe.value), hasta.value))
let reloj = null
function avanzar() {
  clearTimeout(reloj)
  if (hasta.value >= voces.value.length) return (escribe.value = null)
  if (pausa.value || document.hidden) return (reloj = setTimeout(avanzar, 400))
  if (!escribe.value) { escribe.value = voces.value[hasta.value]; reloj = setTimeout(avanzar, 620 + Math.min(500, escribe.value.comentario.length * 4)); return }
  escribe.value = null
  hasta.value++
  reloj = setTimeout(avanzar, 1150)
}
let contadas = '' // qué voces ya se contaron: al volver a deslizar no se repite la escena
watch(() => [voces.value.map((v) => v.id).join(), props.activa], ([ids, activa]) => {
  if (ids === contadas) return
  if (movimientoReducido() || !activa) { hasta.value = Math.min(movimientoReducido() ? voces.value.length : 1, voces.value.length); return }
  hasta.value = contadas ? Math.max(0, voces.value.length - 1) : Math.min(1, voces.value.length) // la primera ya está: nunca se ve vacía
  contadas = ids
  clearTimeout(reloj)
  reloj = setTimeout(avanzar, 1100)
}, { immediate: true })

/* Entrada: las palabras suben una por una, la persona se asoma por detrás de la nota y la etiqueta cae */
onMounted(() => {
  dice.value.querySelectorAll('.palabra i').forEach((el, i) => animar(el, [{ transform: 'translateY(105%) rotate(7deg)' }, { transform: 'none' }], { ...RESORTE.suave, delay: 60 + i * 38 }))
  dice.value.querySelectorAll('.caras > *').forEach((el, i) => saltar(el, { transform: 'scale(0)', opacity: 0 }, { delay: 140 + i * 60 }))
  saltar(nota.value, { transform: 'translateY(46px) scale(0.96)', opacity: 0 }, { con: 'suave' })
  saltar(persona.value?.$el, { transform: 'translateY(90px) scale(0.84)', opacity: 0 }, { delay: 150 })
  saltar(etiqueta.value, { transform: 'translateY(-60px) rotate(22deg) scale(1.5)', opacity: 0 }, { delay: 430 })
})
onBeforeUnmount(() => clearTimeout(reloj))
</script>

<style scoped>
.tema { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 136px; column-gap: 4px; padding: 4px 10px 12px; }
.tema__dice { grid-area: 1 / 1; align-self: center; padding: 2px 0 20px 6px; transform: translateX(calc(var(--p) * 60px)); }
.tema__gente { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; color: var(--lau-tinta-2); font-size: 0.9375rem; font-weight: 600; line-height: 1.25; }
.caras { display: flex; }
.caras > * { margin-left: -9px; box-shadow: 0 0 0 2.5px var(--lau-papel); }
.caras > :first-child { margin-left: 0; }
.tema__pregunta { color: var(--lau-tinta); text-decoration: none; }
/* La letra de la bienvenida y el registro, solo aquí */
.tema h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.75rem; line-height: 1.1; letter-spacing: 0; text-wrap: pretty; overflow-wrap: anywhere; }
.palabra { display: inline-block; white-space: pre; overflow: hidden; vertical-align: top; padding-bottom: 0.12em; margin-bottom: -0.12em; }
.palabra i { display: inline-block; font-style: normal; transform-origin: 0 100%; }
.es-larga h2 { font-size: 1.375rem; line-height: 1.16; }
.tema__extracto { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin: 12px 0 0; max-width: 46ch; color: var(--lau-tinta-2); }

.tema__persona { position: relative; grid-area: 1 / 2; align-self: end; display: block; width: 136px; margin-bottom: -24px; text-decoration: none; }
.tema__fondo { position: absolute; inset: 25% 0 20px; border-radius: 26px 26px 0 0; background: var(--vivo); transform: translateX(calc(var(--p) * -40px)); }
.tema__recorte { position: relative; display: block; transform: translateX(calc(var(--p) * 90px)) rotate(calc(var(--p) * 7deg)); }
.tema__etiqueta { position: relative; z-index: 4; grid-area: 1 / 2; place-self: end; margin: 0 8px -14px -20px; pointer-events: none; padding: 4px 10px 5px; border-radius: 3px 5px 2px 6px / 5px 2px 6px 3px; background: var(--lau-etiqueta); color: var(--lau-etiqueta-tinta); font-family: var(--lau-titular); font-weight: 650; font-size: 0.9375rem; line-height: 1.15; rotate: -4deg; box-shadow: 0 2px 3px rgba(11, 18, 36, 0.18), 0 8px 16px -8px rgba(11, 18, 36, 0.4); }

.tema__nota { position: relative; z-index: 2; grid-column: 1 / -1; padding: 14px 12px 2px; border-radius: var(--lau-r-3) 6px var(--lau-r-3) var(--lau-r-3); background: var(--lau-superficie); box-shadow: var(--lau-sombra-2); }
/* Alto fijo: los globos entran y salen sin mover el resto de Inicio */
.charla { position: relative; display: flex; flex-direction: column; justify-content: flex-end; height: 170px; overflow: hidden; margin: 0 -12px; padding: 0 12px 4px; mask-image: linear-gradient(transparent, #000 16px); -webkit-mask-image: linear-gradient(transparent, #000 16px); }
.charla > * { flex: none; }
.charla__voz { padding-top: 8px; transform-origin: 20% 100%; }
.charla__escribe { display: flex; align-items: flex-end; gap: 8px; margin: 0; padding-top: 8px; }
.charla__escribe > span:last-child { display: flex; gap: 5px; padding: 13px 15px; border-radius: 18px 18px 18px 5px; background: var(--lau-superficie-2); }
.charla__escribe i { width: 8px; height: 8px; border-radius: 50%; background: var(--lau-tinta-3); animation: escribe 900ms ease-in-out infinite; }
.charla__escribe i:nth-child(2) { animation-delay: 130ms; } .charla__escribe i:nth-child(3) { animation-delay: 260ms; }
@keyframes escribe { 0%, 60%, 100% { transform: none; opacity: 0.45; } 30% { transform: translateY(-6px); opacity: 1; } }
.habla-move { transition: transform 420ms var(--lau-asiento); }
.habla-enter-active { transition: transform 460ms var(--lau-asiento), opacity 160ms ease; }
.habla-leave-active { position: absolute; inset-inline: 12px; transition: transform 260ms var(--lau-desliza), opacity 160ms ease; }
.habla-enter-from { opacity: 0; transform: translateY(26px) scale(0.72); }
.habla-leave-to { opacity: 0; transform: translateY(-26px) scale(0.94); }

.tema__nota footer { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
.tema__nota footer a { display: inline-flex; align-items: center; gap: 5px; min-width: 44px; min-height: 44px; padding: 0 10px; white-space: nowrap; color: var(--lau-tinta-2); font-weight: 650; font-size: 0.9375rem; text-decoration: none; }
.tema__todas ion-icon { font-size: 1.25rem; }
.tema__nota footer .util-propio:empty + a { margin-left: -14px; }
.tema__nota footer .tema__responder { margin: 0 2px 6px auto; min-height: 40px; padding: 0 16px; border-radius: 999px; background: var(--lau-tinta); color: var(--lau-papel); transition: transform var(--lau-t-toque) var(--lau-curva); }
.tema__responder:active { transform: scale(0.94); }
@media (max-width: 479px) { .tema__todas > span:last-child { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
@media (max-width: 374px) { .tema { grid-template-columns: minmax(0, 1fr) 112px; } .tema__persona { width: 112px; } .tema h2 { font-size: 1.5rem; } }
@media (min-width: 768px) {
  .tema { grid-template-columns: minmax(0, 1fr) 176px; padding: 0 2px 14px; }
  .tema__persona { width: 176px; }
  .tema h2 { font-size: 2.25rem; }
  .es-larga h2 { font-size: 1.75rem; }
  .tema__nota { padding: 20px 20px 6px; }
  .tema__etiqueta { font-size: 1.0625rem; }
}
@media (min-width: 1300px) {
  /* Titular a la izquierda, persona al centro y la conversación a la derecha */
  .tema { grid-template-columns: minmax(0, 1fr) 208px 400px; align-items: end; padding: 12px 2px 16px; }
  .tema__dice { padding: 0 20px 0 0; }
  .tema h2 { font-size: 2.5rem; line-height: 1.06; }
  .tema__persona { width: 208px; margin-bottom: 0; z-index: 3; }
  .tema__fondo { inset: 22% 0 0; border-radius: 30px; }
  .tema__etiqueta { margin: 0 -18px 46px 0; }
  .tema__nota { grid-area: 1 / 3; margin-left: -22px; padding-left: 40px; border-radius: var(--lau-r-3); }
  .charla { height: 246px; margin-left: -20px; padding-left: 20px; }
}
@media (hover: hover) { .tema__pregunta:hover h2 { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 5px; } }
@media (prefers-reduced-motion: reduce) { .charla__escribe { display: none; } }
</style>
