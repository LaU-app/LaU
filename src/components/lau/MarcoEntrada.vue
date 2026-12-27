<template>
  <!--
    Marco de acceso, registro y recuperación. En el teléfono la foto queda fija detrás y el formulario va sobre un
    degradado oscuro; si el teclado reduce el alto, la foto se encoge arriba y la cara sigue a la vista.
    En escritorio son dos paneles: foto y formulario. fondo="marca" es la entrada morada del registro.
  -->
  <ion-page>
    <ion-content ref="contenido" fixed-slot-placement="before" class="entrada-contenido" :class="[`fondo-${fondo}`, { 'es-compacta': compacta, 'es-oscura': sobreFoto }]">
      <div slot="fixed" class="entrada__fondos" aria-hidden="true">
        <picture v-for="f in FOTOS" :key="f.id" class="entrada__foto" :class="{ 'es-visible': fondo === f.id }">
          <img v-if="f.id === fondo || vistas.has(f.id)" :src="`/entrada/${f.id}-1080.webp`" :srcset="`/entrada/${f.id}-640.webp 640w, /entrada/${f.id}-1080.webp 1080w`" sizes="(min-width: 900px) 56vw, 110vw" alt="" :fetchpriority="f.id === fondo ? 'high' : 'low'" decoding="async" />
        </picture>
        <div class="entrada__marca" :class="{ 'es-visible': fondo === 'marca' }"><template v-if="fondo === 'marca' || vistas.has('marca')"><img v-for="(l, i) in LOGOS" :key="i" src="/LaU1.png" alt="" :style="{ left: `${l[0]}%`, top: `${l[1]}%`, width: `${l[2]}px`, '--giro': `${l[3]}deg`, '--turno': `${i * 35}ms` }" /></template></div>
        <div v-if="ancho && fondo !== 'marca'" class="entrada__lema"><LauLogo :alto="112" blanco etiqueta="" /><p>Tu red universitaria.<br />Todo en un solo lugar.</p></div>
      </div>

      <div class="entrada" :class="{ 'ion-palette-dark': sobreFoto }">
        <header class="entrada__cabeza">
          <button v-if="volverA" type="button" class="lau-icono entrada__volver" aria-label="Volver" @click="$emit('volver')"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
          <router-link v-if="!ancho && logoArriba" to="/welcome" aria-label="LaU, ir a la bienvenida"><LauLogo :alto="34" blanco etiqueta="" /></router-link>
        </header>
        <div v-if="pasos > 1" class="entrada__pasos" role="progressbar" aria-label="Avance del registro" aria-valuemin="1" :aria-valuemax="pasos" :aria-valuenow="paso" :aria-valuetext="`Paso ${paso} de ${pasos}`"><span v-for="n in pasos" :key="n" :class="{ 'es-hecho': n <= paso }" /></div>
        <main class="entrada__cuerpo">
          <router-link v-if="ancho ? fondo === 'marca' : !logoArriba" class="entrada__logo" to="/welcome" aria-label="LaU, ir a la bienvenida"><LauLogo :alto="fondo === 'marca' ? 168 : 104" blanco etiqueta="" /></router-link>
          <div ref="cuerpo" class="entrada__paso">
            <h1 ref="cabeza" tabindex="-1">{{ titulo }}</h1><p v-if="texto" class="entrada__texto">{{ texto }}</p><slot />
          </div>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { IonContent, IonIcon, IonPage } from '@ionic/vue'
import { arrowBack } from 'ionicons/icons'
import LauLogo from './LauLogo.vue'
import { entrarDesde, revelar } from '@/utils/movimiento'

const FOTOS = [{ id: 'estudio' }, { id: 'equipo' }]
// posición (%), ancho (px) y giro de cada logo de fondo del registro
const LOGOS = [[4, 4, 74, 32], [68, 2, 108, 28], [38, 13, 62, 24], [84, 18, 78, 30], [-6, 34, 96, -18], [74, 38, 56, 22], [36, 44, 84, 34], [90, 56, 70, -24], [8, 66, 66, 26], [52, 72, 92, 30], [-4, 88, 84, 20], [80, 86, 104, -16]]

const props = defineProps({
  titulo: { type: String, required: true }, texto: { type: String, default: '' }, volverA: Boolean,
  fondo: { type: String, default: 'estudio' }, paso: { type: Number, default: 1 }, pasos: { type: Number, default: 0 },
})
defineEmits(['volver'])

const contenido = ref(null)
const cabeza = ref(null)
const cuerpo = ref(null)
const compacta = ref(false)
const mq = window.matchMedia?.('(min-width: 900px)')
const ancho = ref(Boolean(mq?.matches))
// En la foto del equipo hay caras a la izquierda: el logo va en la cabecera para no taparlas
const logoArriba = computed(() => compacta.value || props.fondo === 'equipo')
const sobreFoto = computed(() => !ancho.value || props.fondo === 'marca')
const vistas = reactive(new Set([props.fondo])) // las fotos ya mostradas quedan para fundirse al volver

let observador = null
const alCambiarAncho = (e) => (ancho.value = e.matches)
onMounted(() => {
  mq?.addEventListener?.('change', alCambiarAncho)
  const el = contenido.value?.$el
  // El teclado nativo achica el contenido, no la ventana: se mide el contenido
  if (el && typeof ResizeObserver !== 'undefined') {
    observador = new ResizeObserver(([e]) => (compacta.value = e.contentRect.height > 0 && e.contentRect.height < 640))
    observador.observe(el)
  }
  revelar(el?.querySelectorAll('.entrada__logo, .entrada__paso > *') ?? [])
})
onBeforeUnmount(() => {
  mq?.removeEventListener?.('change', alCambiarAncho)
  observador?.disconnect()
})
watch(() => props.fondo, (f) => vistas.add(f), { flush: 'pre' })
// Avanzar entra desde la derecha; volver, desde la izquierda. Los campos se pueden usar desde el primer cuadro.
watch(() => props.paso, async (n, antes) => {
  await nextTick()
  contenido.value?.$el.scrollToTop?.(0)
  entrarDesde(cuerpo.value, n > antes ? 1 : -1)
})
defineExpose({ enfocar: () => cabeza.value?.focus({ preventScroll: true }) })
</script>

<style scoped>
.entrada-contenido { --background: #0d0716; }
.fondo-marca { --background: var(--lau-marca); }
.entrada__fondos { inset: 0; overflow: hidden; pointer-events: none; }
.entrada__foto, .entrada__marca { position: absolute; inset: 0; opacity: 0; transition: opacity var(--lau-t-cambio) ease; }
.es-visible { opacity: 1; }
.entrada__foto { height: 66%; }
.entrada__foto img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0; }
.entrada__foto::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, #0d0716 1%, rgba(13, 7, 22, 0.86) 26%, rgba(13, 7, 22, 0.3) 58%, rgba(13, 7, 22, 0.12)); }
.entrada__marca { background: var(--lau-marca); }
.entrada__marca img { position: absolute; opacity: 0.1; rotate: var(--giro); animation: logo-asienta 420ms var(--lau-curva) var(--turno) backwards; }
@keyframes logo-asienta { from { opacity: 0; transform: translateY(46px) rotate(-22deg) scale(0.8); } }

.entrada { position: relative; display: flex; flex-direction: column; min-height: 100%; padding: calc(8px + var(--ion-safe-area-top, 0px)) 24px calc(24px + env(safe-area-inset-bottom)); }
.es-oscura .entrada { color: #fff; --lau-tinta: #fff; --lau-tinta-2: rgba(255, 255, 255, 0.86); --lau-superficie: rgba(28, 17, 44, 0.82); --lau-linea: rgba(255, 255, 255, 0.28); --lau-linea-fuerte: rgba(255, 255, 255, 0.52); --lau-tinta-3: rgba(255, 255, 255, 0.72); }
.entrada__cabeza { display: flex; align-items: center; gap: 12px; min-height: 48px; margin-left: -4px; }
.entrada__cabeza a { display: grid; min-height: 44px; place-items: center; }
.es-oscura .entrada__volver { background: rgba(20, 10, 32, 0.46); color: #fff; }
.entrada__pasos { display: flex; gap: 8px; margin: 10px 0 0; }
.entrada__pasos span { flex: 1; height: 4px; border-radius: 2px; background: rgba(var(--lau-tinta-rgb), 0.18); overflow: hidden; }
.es-oscura .entrada__pasos span { background: rgba(255, 255, 255, 0.34); }
.entrada__pasos span::after { content: ''; display: block; height: 100%; border-radius: inherit; background: var(--lau-marca); transform: scaleX(0); transform-origin: 0 50%; transition: transform var(--lau-t-menu) var(--lau-desliza); }
.es-oscura .entrada__pasos span::after { background: #fff; }
.entrada__pasos .es-hecho::after { transform: scaleX(1); }

/* La columna se apoya abajo: arriba queda libre la foto */
.entrada__cuerpo { display: flex; flex: 1; flex-direction: column; justify-content: flex-end; width: 100%; max-width: 480px; margin: 0 auto; padding-top: 112px; }
.entrada__logo { align-self: flex-start; margin: 0 0 14px -2px; border-radius: var(--lau-r-1); }
h1 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.75rem; line-height: 1.14; letter-spacing: 0.01em; text-transform: uppercase; outline: none; }
.entrada__texto { margin: 8px 0 0; font-size: 1.0625rem; color: var(--lau-tinta-2); text-wrap: pretty; }

.es-compacta .entrada__foto { height: 250px; }
.es-compacta .entrada__foto img { object-position: 50% 17%; }
.es-compacta .entrada__cuerpo { padding-top: 84px; }
.es-compacta h1 { font-size: 1.375rem; }
.es-compacta .entrada__texto { display: none; }
.es-compacta :deep(.formulario) { gap: 12px; margin-top: 12px; }

.fondo-marca .entrada__cuerpo { justify-content: center; align-items: center; padding: 12px 0 32px; text-align: center; }
.fondo-marca .entrada__logo { align-self: center; margin: 0 0 36px; }
.fondo-marca .entrada__paso { width: 100%; }
.fondo-marca h1 { font-family: var(--lau-titular); font-weight: 650; font-size: 1.375rem; letter-spacing: 0; text-transform: none; }

@media (min-width: 900px) {
  .entrada-contenido:not(.fondo-marca) { --background: var(--lau-papel); }
  .entrada__foto { inset: 0 auto 0 0; width: 56%; height: 100% !important; }
  .entrada__foto::after { background: linear-gradient(to top, rgba(13, 7, 22, 0.94), rgba(13, 7, 22, 0.5) 26%, rgba(13, 7, 22, 0.02) 56%); }
  .entrada__lema { position: absolute; left: 48px; bottom: 48px; width: calc(56% - 96px); color: #fff; }
  .entrada__lema p { margin: 14px 0 0; font-family: var(--lau-marquesina); font-size: 2.25rem; line-height: 1.16; text-transform: uppercase; }
  .entrada { margin-left: 56%; padding: 32px 48px 40px; }
  .fondo-marca .entrada { margin-left: 0; }
  .entrada__cabeza, .entrada__pasos { width: 100%; max-width: 440px; margin-inline: auto; }
  .entrada__cuerpo, .es-compacta .entrada__cuerpo { max-width: 440px; justify-content: center; padding: 24px 0; }
  .entrada__logo { margin-bottom: 20px; }
  h1, .es-compacta h1 { font-size: 2.25rem; }
  .es-compacta .entrada__texto { display: block; }
  .fondo-marca h1 { font-size: 1.625rem; }
}
</style>
