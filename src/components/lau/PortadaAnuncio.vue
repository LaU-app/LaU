<template>
  <!-- Anuncio o noticia: la tarjeta queda por debajo y los objetos se salen del cuadro, como el resto de LaU -->
  <div class="anuncio" :style="{ '--fondo': T.fondo, '--tinta': T.tinta }">
    <div ref="caja" class="anuncio__caja">
      <img v-if="slide.imagen_url && !fallo" class="anuncio__foto" :src="getFullImageUrl(slide.imagen_url)" alt="" loading="lazy" @error="fallo = true" />
      <p class="anuncio__quien"><LauLogo :alto="26" blanco etiqueta="LaU" />{{ T.texto }}</p>
      <h2>{{ slide.titulo }}</h2>
      <p class="anuncio__cuerpo">{{ slide.contenido }}</p>
      <div class="anuncio__pie">
        <button type="button" class="anuncio__boton" @click="actuar">{{ slide.accion_url ? slide.accion_texto || 'Ver más' : 'Leer' }}</button>
        <time :datetime="slide.desde">{{ hace(slide.desde) }}</time>
      </div>
    </div>
    <span v-for="(s, i) in T.stickers" :key="s" class="anuncio__sticker" :class="`lugar-${i + 1}`" aria-hidden="true"><svg :viewBox="CAJA_STICKER" v-html="pintarSticker(s)" /></span>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import LauLogo from './LauLogo.vue'
import { hace } from '@/utils/formato'
import { getFullImageUrl } from '@/utils/imageUtils'
import { saltar } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { marcarAnuncio } from '@/utils/usePortada'

const props = defineProps({ slide: { type: Object, required: true }, activa: Boolean })
const emit = defineEmits(['leer'])
const router = useRouter()
const fallo = ref(false)
const caja = ref(null)
const TIPOS = {
  info: { texto: 'Pasa en tu U', fondo: '#0054e9', tinta: '#fff', stickers: ['foco', 'estrella', 'cohete'] },
  feature: { texto: 'Nuevo en LaU', fondo: '#8a2be2', tinta: '#fff', stickers: ['sol', 'corazon', 'rayo'] },
  update: { texto: 'Actualización', fondo: '#0b7a48', tinta: '#fff', stickers: ['planta', 'rayo', 'birrete'] },
}
const T = computed(() => TIPOS[props.slide.tipo] ?? TIPOS.info)
function actuar() {
  const url = props.slide.accion_url
  if (!url) emit('leer')
  else if (/^https?:/.test(url)) window.open(url, '_blank', 'noopener')
  else if (url.startsWith('/')) router.push(url)
}
// Se cuenta como visto si de verdad estuvo a la vista
let reloj = null
watch(() => props.activa, (si) => { clearTimeout(reloj); if (si) reloj = setTimeout(() => marcarAnuncio(props.slide), 1800) }, { immediate: true })
onMounted(() => {
  saltar(caja.value, { transform: 'translateY(40px) scale(0.94)', opacity: 0 }, { con: 'suave' })
  caja.value.parentElement.querySelectorAll('.anuncio__sticker').forEach((el, i) => saltar(el, { transform: 'translateY(120px) rotate(-70deg) scale(0.3)', opacity: 0 }, { delay: 180 + i * 90 }))
})
onBeforeUnmount(() => clearTimeout(reloj))
</script>

<style scoped>
.anuncio { position: relative; display: grid; height: 100%; padding: 34px 10px 12px; color: var(--tinta); }
.anuncio__caja { position: relative; display: flex; flex-direction: column; min-height: 312px; padding: 18px 18px 16px; border-radius: 30px; background: var(--fondo); overflow: hidden; box-shadow: var(--lau-sombra-2); }
.anuncio__foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.42; transform: scale(1.1) translateX(calc(var(--p) * 60px)); }
.anuncio__caja > :not(.anuncio__foto) { position: relative; }
.anuncio__quien { display: flex; align-items: center; gap: 8px; margin: 0; font-weight: 650; }
.anuncio h2 { max-width: 13ch; margin-top: auto; padding-top: 26px; font-family: var(--lau-marquesina); font-weight: 400; font-size: 2rem; line-height: 1.06; letter-spacing: 0; text-wrap: balance; transform: translateX(calc(var(--p) * 70px)); }
.anuncio__cuerpo { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; max-width: 46ch; margin: 10px 0 14px; line-height: 1.4; }
.anuncio__pie { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 0.9375rem; }
.anuncio__boton { min-height: 46px; padding: 0 20px; border: 0; border-radius: 999px; background: #fff; color: #15121c; font-weight: 700; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.anuncio__boton:active { transform: scale(0.94); }
.anuncio__boton:focus-visible { outline-color: #fff; }
/* Más grandes que el cuadro y por encima de su borde */
.anuncio__sticker { position: absolute; pointer-events: none; }
.anuncio__sticker svg { display: block; width: 100%; overflow: visible; filter: drop-shadow(0 6px 7px rgba(11, 6, 28, 0.3)); animation: flota-anuncio 4.2s ease-in-out infinite alternate; }
.lugar-1 { right: 24px; top: 2px; width: 126px; rotate: 9deg; translate: calc(var(--p) * 120px) 0; }
.lugar-2 { right: 132px; top: 74px; width: 62px; rotate: -14deg; translate: calc(var(--p) * 200px) 0; } .lugar-2 svg { animation-delay: -1.5s; }
.lugar-3 { right: 2px; top: 144px; width: 92px; rotate: -8deg; translate: calc(var(--p) * 60px) 0; } .lugar-3 svg { animation-delay: -2.7s; }
@keyframes flota-anuncio { from { transform: translateY(-5px) rotate(-3deg); } to { transform: translateY(7px) rotate(4deg); } }
@media (max-width: 374px) { .anuncio h2 { font-size: 1.625rem; } .lugar-1 { width: 100px; } .lugar-2 { display: none; } }
@media (min-width: 768px) { .anuncio { padding: 34px 2px 14px; } .anuncio__caja { padding: 24px 28px 22px; } .anuncio h2 { max-width: 16ch; font-size: 3rem; } .lugar-1 { right: 70px; width: 190px; } .lugar-2 { right: 270px; top: 90px; width: 92px; } .lugar-3 { right: 12px; top: 176px; width: 128px; } }
@media (prefers-reduced-motion: reduce) { .anuncio__sticker svg { animation: none; } }
</style>
