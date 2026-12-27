<template>
  <!-- Píldora flotante: aparece cuando la tarjeta sale de la vista y la carátula viaja entre las dos. Se cierra deslizándola o con su botón. -->
  <Transition :css="false" @enter="entrar" @leave="salir">
    <div v-if="visible" ref="pildora" class="mini" :class="{ 'sobre-escribir': estado.oculta }" role="region" aria-label="Canción en reproducción" :style="{ '--tono': reproductor.color.fondo, '--tono-rgb': reproductor.color.rgb, '--sobre': reproductor.color.sobre }">
      <SuperficieMenu :ancho="ancho" :alto="60" densa />
      <OndaMusica :progreso="reproductor.progreso" :sonando="reproductor.sonando" :rgb="reproductor.color.rgb" />
      <button type="button" class="mini__datos" :aria-label="`Ir al hilo de ${reproductor.post.itunes_track_name}`" @click="irAlHilo">
        <span class="mini__portada"><img v-if="reproductor.post.itunes_artwork_url" :src="reproductor.post.itunes_artwork_url" alt="" width="44" height="44" /><IconoTipo v-else tipo="musica" /></span>
        <span class="mini__texto"><strong>{{ reproductor.post.itunes_track_name }}</strong><small>{{ reproductor.post.itunes_artist_name }}</small></span>
      </button>
      <span v-if="reproductor.sonando" class="ecualizador" aria-hidden="true"><i /><i /><i /></span>
      <button type="button" class="mini__boton" :aria-label="reproductor.sonando ? 'Pausar' : 'Reproducir'" @click="alternarMusica(reproductor.post)"><ion-icon :icon="reproductor.sonando ? pause : play" aria-hidden="true" /></button>
      <button type="button" class="lau-icono" aria-label="Cerrar reproductor" @click="cerrarMusica"><ion-icon :icon="close" aria-hidden="true" /></button>
    </div>
  </Transition>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon, createGesture } from '@ionic/vue'
import { close, pause, play } from 'ionicons/icons'
import IconoTipo from './IconoTipo.vue'
import OndaMusica from './OndaMusica.vue'
import SuperficieMenu from './SuperficieMenu.vue'
import { alternarMusica, caratulaVisible, cerrarMusica, reproductor } from '@/utils/reproductor'
import { CURVAS, TIEMPO, animar, movimientoReducido, viajar } from '@/utils/movimiento'
import { ocultarBarra, useNavegacion } from '@/utils/useNavegacion'

const emit = defineEmits(['cambio'])
const router = useRouter()
const { estado } = useNavegacion()
const visible = computed(() => Boolean(reproductor.post) && !reproductor.tarjetaVisible && !ocultarBarra.value) // al decorar el perfil cede su lugar
const pildora = ref(null)
const ancho = ref(0)
let gesto = null
let ultima = null // rectángulo de la carátula mientras la tarjeta estuvo a la vista
watch(visible, (v) => emit('cambio', v), { immediate: true })
watch(() => [reproductor.post?.id, reproductor.tarjetaVisible, reproductor.tiempo], () => {
  const r = caratulaVisible()?.getBoundingClientRect()
  if (r?.width) ultima = r
}, { flush: 'post' })

function entrar(el, listo) {
  ancho.value = Math.round(el.getBoundingClientRect().width)
  if (ultima) viajar(el.querySelector('.mini__portada'), ultima, { duration: TIEMPO.entrada, easing: CURVAS.desliza })
  const a = animar(el, [{ opacity: 0, transform: 'translateY(22px) scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: TIEMPO.menu, easing: CURVAS.desliza })
  a ? (a.onfinish = a.oncancel = listo) : listo()
  arrastrar(el)
}
function salir(el, listo) {
  gesto?.destroy()
  gesto = null
  const caratula = caratulaVisible()
  // De vuelta en la tarjeta: la carátula regresa desde la píldora
  if (caratula && !movimientoReducido()) viajar(caratula, el.querySelector('.mini__portada')?.getBoundingClientRect(), { duration: TIEMPO.menu, easing: CURVAS.desliza })
  const a = animar(el, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(14px) scale(0.96)' }], { duration: TIEMPO.toque, fill: 'forwards' })
  a ? (a.onfinish = a.oncancel = listo) : listo()
}
function arrastrar(el) {
  gesto?.destroy()
  gesto = createGesture({
    el, gestureName: 'cerrar-reproductor', direction: 'x', threshold: 12,
    onMove: ({ deltaX }) => Object.assign(el.style, { transform: `translateX(${deltaX}px)`, opacity: String(1 - Math.min(0.8, Math.abs(deltaX) / 280)) }),
    onEnd: ({ deltaX }) => {
      Object.assign(el.style, { transform: '', opacity: '' })
      if (Math.abs(deltaX) > 100) {
        const a = animar(el, [{ transform: `translateX(${deltaX}px)`, opacity: 0.6 }, { transform: `translateX(${Math.sign(deltaX) * 110}%)`, opacity: 0 }], { duration: 180, fill: 'forwards' })
        a ? (a.onfinish = cerrarMusica) : cerrarMusica()
      } else animar(el, [{ transform: `translateX(${deltaX}px)` }, { transform: 'none' }], { duration: TIEMPO.cambio, easing: CURVAS.asienta })
    },
  })
  gesto.enable(true)
}
async function irAlHilo() {
  const { id } = reproductor.post
  await nextTick()
  if (Number(id)) router.push(`/tabs/post/${id}`)
}
onBeforeUnmount(() => gesto?.destroy())
</script>

<style scoped>
.mini { position: absolute; z-index: 21; left: 14px; right: 14px; bottom: calc(var(--lau-nav-space) + 10px); display: flex; align-items: center; gap: 8px; height: 60px; max-width: 440px; margin: 0 auto; padding: 0 6px 0 8px; border-radius: 30px; touch-action: pan-y; }
/* En un hilo o una conversación, por encima del campo para escribir */
.mini.sobre-escribir { bottom: calc(84px + env(safe-area-inset-bottom)); }
.mini > * { position: relative; }
.mini > :is(.superficie, .onda) { position: absolute; }
.mini__datos { display: flex; flex: 1; align-items: center; gap: 10px; min-width: 0; height: 100%; padding: 0; border: 0; background: none; color: var(--lau-tinta); text-align: left; cursor: pointer; }
.mini__portada { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; overflow: hidden; background: var(--lau-musica-suave); color: var(--lau-musica); box-shadow: 0 2px 6px rgba(20, 8, 38, 0.3); }
.mini__portada img { width: 100%; height: 100%; object-fit: cover; }
.mini__texto { display: grid; min-width: 0; line-height: 1.25; }
.mini__texto > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mini__texto small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.mini__boton { display: grid; place-items: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--tono); color: var(--sobre); font-size: 1.25rem; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.mini__boton:active { transform: scale(0.9); }
@media (min-width: 768px) { .mini { left: 24px; right: auto; bottom: 24px; width: 380px; margin: 0; } .mini.sobre-escribir { bottom: 92px; } }
</style>
