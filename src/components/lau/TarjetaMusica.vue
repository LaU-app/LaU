<template>
  <!-- La tarjeta de música de LaU: portada con relieve, ola de avance y acento sacado de la carátula -->
  <div ref="tarjeta" class="musica" :class="{ 'es-ambiente': isAmbientMode && post.itunes_artwork_url, 'esta-actual': actual }" :style="{ '--tono': color.fondo, '--tono-rgb': color.rgb, '--sobre': color.sobre }" @click.stop="post.itunes_preview_url && alternarMusica(post)">
    <span v-if="isAmbientMode && post.itunes_artwork_url" class="musica__ambiente" aria-hidden="true"><img :src="post.itunes_artwork_url" alt="" loading="lazy" /></span>
    <OndaMusica v-if="actual" :progreso="reproductor.progreso" :sonando="suena" :rgb="color.rgb" />
    <span class="musica__funda" :class="{ 'esta-afuera': suena }"><svg class="musica__disco" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="46" fill="#15121c" /><g fill="none" stroke="#4a4458" stroke-width="1.600"><circle cx="48" cy="48" r="38" /><circle cx="48" cy="48" r="31" /></g><circle cx="48" cy="48" r="18" :fill="color.fondo" /><circle cx="48" cy="48" r="4" fill="#fff" /><path d="M17 32a35 35 0 0 1 15-15" stroke="#8d84b8" stroke-width="5" fill="none" stroke-linecap="round" /></svg>
    <span class="musica__portada" data-caratula><img v-if="post.itunes_artwork_url && !sinPortada" :src="post.itunes_artwork_url" alt="" width="70" height="70" loading="lazy" decoding="async" @error="sinPortada = true" /><IconoTipo v-else tipo="musica" /></span></span>
    <button v-if="post.itunes_preview_url" type="button" class="musica__boton" :aria-label="`${suena ? 'Pausar' : 'Escuchar'} ${post.itunes_track_name || 'la canción'}`" @click.stop="alternarMusica(post)"><ion-icon :icon="suena ? pause : play" aria-hidden="true" /></button>
    <span class="musica__datos"><strong ref="titulo" :class="{ corre: largo && suena }"><span>{{ post.itunes_track_name || 'Canción' }}</span><span v-if="largo && suena" aria-hidden="true">{{ post.itunes_track_name }}</span></strong><small>{{ actual && reproductor.error ? 'No pudimos reproducirla. Tocá para reintentar.' : post.itunes_artist_name || 'Artista' }}</small></span>
    <span class="musica__tiempo"><span v-if="suena" class="ecualizador" aria-hidden="true"><i /><i /><i /></span>{{ !post.itunes_preview_url ? 'Sin vista previa' : actual && reproductor.tiempo ? minutos(reproductor.tiempo) : minutos((actual && reproductor.duracion) || 30) }}</span>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { pause, play } from 'ionicons/icons'
import IconoTipo from './IconoTipo.vue'
import OndaMusica from './OndaMusica.vue'
import { COLOR_BASE, colorDe } from '@/utils/colorPortada'
import { alternarMusica, anotarTarjeta, minutos, reproductor } from '@/utils/reproductor'
import { useAmbientMode } from '@/utils/useAmbientMode'

const props = defineProps({ post: { type: Object, required: true } })
const { isAmbientMode } = useAmbientMode()
const tarjeta = ref(null)
const titulo = ref(null)
const largo = ref(false)
const sinPortada = ref(false)
const color = ref(COLOR_BASE)
const actual = computed(() => reproductor.post?.id === props.post.id)
const suena = computed(() => actual.value && reproductor.sonando)
watch(suena, (si) => si && (largo.value = titulo.value.scrollWidth > titulo.value.clientWidth + 2))

let observador = null
let anotado = null
watch(() => props.post.itunes_artwork_url, () => (sinPortada.value = false))
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return
  observador = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) colorDe(props.post.itunes_artwork_url).then((c) => (color.value = c)) // el color se calcula al verse
    anotarTarjeta((anotado = props.post.id), tarjeta.value, e.isIntersecting)
  }, { threshold: 0.35 })
  observador.observe(tarjeta.value)
})
onBeforeUnmount(() => {
  observador?.disconnect()
  if (anotado !== null) anotarTarjeta(anotado, tarjeta.value, false)
})
</script>

<style scoped>
.musica { position: relative; display: flex; align-items: center; gap: 12px; min-height: 94px; padding: 12px 14px 12px 12px; border-radius: 16px; background: var(--lau-superficie-2); overflow: hidden; cursor: pointer; isolation: isolate; -webkit-tap-highlight-color: transparent; }
.musica > * { position: relative; }
.musica > .onda { position: absolute; }
.musica__funda { flex: none; transition: margin 460ms var(--lau-asiento); }
.musica__funda.esta-afuera { margin-right: 24px; }
.musica__disco { position: absolute; left: 3px; top: 3px; width: 64px; height: 64px; animation: gira 3.2s linear infinite; animation-play-state: paused; transition: translate 460ms var(--lau-asiento); }
.esta-afuera .musica__disco { translate: 30px 0; animation-play-state: running; }
@keyframes gira { to { transform: rotate(360deg); } }
.musica__portada { position: relative; display: grid; place-items: center; flex: none; width: 70px; height: 70px; border-radius: 12px; overflow: hidden; background: var(--lau-musica-suave); color: var(--lau-musica); box-shadow: 0 5px 12px rgba(20, 8, 38, 0.32); }
.musica__portada img { width: 100%; height: 100%; object-fit: cover; }
.musica__portada .icono-tipo { width: 32px; height: 32px; }
.musica__boton { display: grid; place-items: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--tono); color: var(--sobre); font-size: 1.25rem; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.musica__boton:active { transform: scale(0.9); }
.musica__datos { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
.musica strong { display: flex; gap: 36px; overflow: hidden; white-space: nowrap; font-size: 1.0625rem; }
.musica strong:not(.corre) > span { overflow: hidden; text-overflow: ellipsis; }
.musica strong.corre > span { flex: none; animation: corre 9s linear infinite; }
@keyframes corre { 0%, 22% { transform: none; } 100% { transform: translateX(calc(-100% - 36px)); } }
.musica small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.musica__tiempo { display: grid; justify-items: end; gap: 5px; flex: none; max-width: 84px; font-size: 0.8125rem; font-weight: 650; font-variant-numeric: tabular-nums; text-align: right; }
/* Modo Ambiente: la carátula, difuminada, es el fondo */
.musica > .musica__ambiente { position: absolute; inset: 0; z-index: -1; overflow: hidden; background: #150b22; }
.musica__ambiente img { width: 100%; height: 100%; object-fit: cover; filter: blur(16px) saturate(1.3); transform: scale(1.35); opacity: 0.62; }
.es-ambiente { background: #150b22; }
.es-ambiente, .es-ambiente small { color: #fff; }
.es-ambiente :is(strong, small, .musica__tiempo) { text-shadow: 0 1px 5px rgba(0, 0, 0, 0.75); }
@media (max-width: 359px) { .musica { gap: 9px; } .musica__portada { width: 56px; height: 56px; } }
</style>
