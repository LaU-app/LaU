<template>
  <!-- Fotos de estudiantes de LaU. Se desliza con el dedo, el teclado o los puntos; avanza solo hasta que alguien lo toca o lo pausa. -->
  <section class="carrusel" role="group" aria-roledescription="carrusel" aria-label="Estudiantes que usan LaU" @pointerdown="detener" @keydown="detener">
    <div ref="riel" class="carrusel__riel" tabindex="0" aria-label="Fotos, se deslizan hacia los lados" @scroll.passive="alDeslizar">
      <figure v-for="(alt, i) in FOTOS" :key="alt" :aria-label="`${i + 1} de ${FOTOS.length}`"><img :src="`/entrada/campus-${i + 1}-960.webp`" :srcset="`/entrada/campus-${i + 1}-520.webp 520w, /entrada/campus-${i + 1}-960.webp 960w`" :sizes="sizes" :alt="alt" width="960" height="640" :loading="i ? 'lazy' : 'eager'" :fetchpriority="i ? 'auto' : 'high'" decoding="async" /></figure>
    </div>
    <div class="carrusel__mandos">
      <div class="carrusel__puntos"><i :style="{ transform: `translateX(${actual * 24}px)` }" aria-hidden="true" /><button v-for="(alt, i) in FOTOS" :key="alt" type="button" :aria-label="`Foto ${i + 1}`" :aria-current="i === actual ? 'true' : undefined" @click="ir(i)" /></div>
      <button v-if="!quieto" type="button" class="carrusel__pausa" :aria-label="andando ? 'Pausar el carrusel' : 'Seguir con el carrusel'" @pointerdown.stop @keydown.stop @click="andando = !andando"><ion-icon :icon="andando ? pause : play" aria-hidden="true" /></button>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { pause, play } from 'ionicons/icons'
import { movimientoReducido } from '@/utils/movimiento'

defineProps({ sizes: { type: String, default: '100vw' } })
const FOTOS = ['Cinco estudiantes en el pasillo de su facultad', 'Un grupo con uniforme de salud, en el campus', 'Estudiantes en el aula, entre clases', 'Cuatro estudiantes en las gradas de la facultad', 'Un grupo con uniforme verde y una iguana', 'Compañeras y compañeros con camisa azul en el campus']
const riel = ref(null)
const actual = ref(0)
const quieto = movimientoReducido()
const andando = ref(!quieto)
let reloj = null

const alDeslizar = () => (actual.value = Math.round(riel.value.scrollLeft / riel.value.clientWidth))
const ir = (i) => riel.value?.scrollTo({ left: i * riel.value.clientWidth, behavior: quieto ? 'auto' : 'smooth' })
const detener = () => (andando.value = false)
const avanzar = () => !document.hidden && riel.value?.offsetParent && ir((actual.value + 1) % FOTOS.length)
watch(andando, (si) => {
  clearInterval(reloj)
  if (si) reloj = setInterval(avanzar, 3800)
}, { immediate: true })
let observador = null
onMounted(() => {
  // Al girar el teléfono la foto actual sigue en su lugar
  observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => riel.value?.scrollTo({ left: actual.value * riel.value.clientWidth, behavior: 'instant' }))
  observador?.observe(riel.value)
})
onBeforeUnmount(() => {
  clearInterval(reloj)
  observador?.disconnect()
})
</script>

<style scoped>
.carrusel__riel { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; border-radius: var(--lau-r-3); background: var(--lau-superficie-2); box-shadow: var(--lau-sombra-2); }
.carrusel__riel::-webkit-scrollbar { display: none; }
figure { flex: 0 0 100%; margin: 0; scroll-snap-align: start; scroll-snap-stop: always; }
figure img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; }
.carrusel__mandos { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 40px; }
.carrusel__puntos { position: relative; display: flex; }
.carrusel__puntos button { display: grid; place-items: center; width: 24px; height: 32px; padding: 0; border: 0; background: none; cursor: pointer; }
.carrusel__puntos button::before { content: ''; width: 8px; height: 8px; border-radius: 4px; background: var(--lau-linea-fuerte); opacity: 0.55; }
.carrusel__puntos i { position: absolute; left: 0; top: 12px; width: 24px; height: 8px; border-radius: 4px; background: var(--lau-marca); transition: transform var(--lau-t-menu) var(--lau-desliza); z-index: 1; pointer-events: none; }
.carrusel__pausa { display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--lau-tinta-2); font-size: 1rem; cursor: pointer; }
</style>
