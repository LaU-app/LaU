<template>
  <!--
    La portada: la conversación en la que más gente participa ahora y los anuncios de la U. Se pasa con el dedo; las capas
    de cada página viajan a distinta velocidad.
  -->
  <section class="portada" aria-roledescription="carrusel" aria-label="Lo que se está hablando">
    <div ref="pista" class="portada__pista" @scroll.passive="alDeslizar">
      <article v-for="(s, i) in slides" :key="claveDe(s)" class="pagina" :class="`es-${s.clase}`" :data-pagina="i" :aria-label="`${i + 1} de ${slides.length}`" :inert="i !== activa || undefined">
        <PortadaHilo v-if="s.clase === 'hilo'" :slide="s" :activa="i === activa" :data-hilo="s.hilo.id" @abrir="$emit('abrir', s.hilo)" />
        <PortadaAnuncio v-else :slide="s" :activa="i === activa" @leer="$emit('leer', s)" />
      </article>
    </div>
    <div v-if="slides.length > 1" class="portada__puntos" role="group" aria-label="Páginas de la portada">
      <button v-for="(s, i) in slides" :key="claveDe(s)" type="button" :aria-label="s.clase === 'hilo' ? 'Lo más conversado' : `Anuncio: ${s.titulo}`" :aria-current="i === activa || undefined" @click="ir(i)"><i /></button>
    </div>
  </section>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import PortadaAnuncio from './PortadaAnuncio.vue'
import PortadaHilo from './PortadaHilo.vue'
import { movimientoReducido } from '@/utils/movimiento'

const props = defineProps({ slides: { type: Array, required: true } })
defineEmits(['abrir', 'leer'])
const pista = ref(null)
const activa = ref(0)
const claveDe = (s) => (s.clase === 'hilo' ? `h${s.hilo.id}` : `a${s.id}`)
let cuadro = 0
/** --p va de -1 a 1 según qué tan lejos está cada página: con eso las capas se separan al deslizar */
function acomodar() {
  cuadro = 0
  const el = pista.value
  if (!el?.clientWidth) return
  const lugar = el.scrollLeft / el.clientWidth
  activa.value = Math.max(0, Math.min(props.slides.length - 1, Math.round(lugar)))
  if (!movimientoReducido()) for (const [i, h] of [...el.children].entries()) h.style.setProperty('--p', Math.max(-1, Math.min(1, i - lugar)).toFixed(3))
}
const alDeslizar = () => { cuadro ||= requestAnimationFrame(acomodar) }
const ir = (i) => pista.value.scrollTo({ left: i * pista.value.clientWidth, behavior: movimientoReducido() ? 'auto' : 'smooth' })
onMounted(acomodar)
watch(() => props.slides.map(claveDe).join(), async () => { await nextTick(); acomodar() })
</script>

<style scoped>
.portada { position: relative; min-width: 0; margin-bottom: 12px; }
.portada__pista { display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.pagina { --p: 0; position: relative; flex: 0 0 100%; min-width: 0; scroll-snap-align: center; scroll-snap-stop: always; }
.portada__puntos { display: flex; justify-content: center; margin-top: -4px; }
.portada__puntos button { display: grid; place-items: center; min-width: 26px; height: 28px; padding: 0 4px; border: 0; background: none; cursor: pointer; }
.portada__puntos i { display: block; width: 8px; height: 8px; border-radius: 8px; background: var(--lau-linea-fuerte); opacity: 0.55; transition: width var(--lau-t-menu) var(--lau-asiento), opacity 200ms ease, background-color 200ms ease; }
.portada__puntos [aria-current] i { width: 26px; background: var(--lau-tinta); opacity: 1; }
/* Aire a los lados: las sombras no se cortan contra el borde del carrusel */
@media (min-width: 768px) { .portada { margin: 0 0 20px; } .portada__pista { margin: 0 -20px; } .pagina { box-sizing: border-box; padding: 0 20px 6px; } }
@media (min-width: 1300px) { .portada { grid-column: 1 / -1; } }
</style>
