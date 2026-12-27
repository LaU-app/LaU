<template>
  <!-- Tu propio sticker: una foto, una forma y un borde. Se arma en el teléfono; solo sube el resultado. -->
  <DialogoLau ref="dialogo" titulo="Tu sticker" @cerrar="$emit('cerrar')">
    <template #accion><button type="button" class="lau-boton lau-boton--primario" :disabled="Boolean(ocupado) || !lista || faltaTrazo" @click="guardar">{{ ocupado === 'guardando' ? 'Guardando…' : 'Guardar' }}</button></template>
    <div class="taller">
      <div ref="mesa" class="taller__mesa" :class="{ 'es-trazo': faltaTrazo }" :style="{ '--fondo': fondo }" role="group" tabindex="0" :aria-label="faltaTrazo ? 'Tu foto. Rodeá con el dedo lo que querés recortar' : 'Tu sticker. Movelo con las flechas, acercalo con más y menos'"
        @pointerdown="bajar" @pointermove="mover" @pointerup="subir" @pointercancel="subir" @wheel.prevent="rueda" @keydown="teclas">
        <canvas ref="salida" :width="LADO" :height="LADO" aria-hidden="true" />
        <svg v-if="trazando.length" class="taller__trazo" :viewBox="`0 0 ${LADO} ${LADO}`" aria-hidden="true"><polyline :points="trazando.map((p) => `${p.x},${p.y}`).join(' ')" /></svg>
      </div>
      <p v-if="error" class="lau-error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>
      <p v-else class="taller__guia" role="status">{{ guia }}</p>

      <div class="taller__fila" role="radiogroup" aria-label="Forma"><button v-for="f in FORMAS" :key="f.id" type="button" role="radio" class="lau-chip" :aria-checked="forma === f.id" :disabled="Boolean(ocupado)" @click="darForma(f.id)">{{ f.texto }}</button></div>
      <fieldset class="taller__ajustes" :disabled="faltaTrazo"><legend class="solo-lector">Ajustar la foto</legend>
        <label><span>Tamaño</span><input v-model.number="ajuste.escala" type="range" :min="LIMITES.min" :max="LIMITES.max" step="0.05" :aria-valuetext="`${Math.round(ajuste.escala * 100)} por ciento`" /></label>
        <label><span>Girar</span><input v-model.number="ajuste.giro" type="range" min="-180" max="180" step="1" :aria-valuetext="`${ajuste.giro} grados`" /></label>
      </fieldset>
      <div class="taller__fila es-centro" role="radiogroup" aria-label="Borde"><button v-for="b in BORDES" :key="b.id" type="button" role="radio" class="gota" :class="{ 'es-nada': !b.id }" :aria-checked="borde === b.id" :aria-label="`Borde ${b.texto}`" :style="{ '--c': b.id || 'transparent' }" @click="borde = b.id" /></div>
      <div class="taller__fila" role="radiogroup" aria-label="Efecto"><button v-for="f in EFECTOS" :key="f.id" type="button" role="radio" class="lau-chip" :aria-checked="efecto === f.id" @click="efecto = f.id">{{ f.texto }}</button></div>
      <div class="taller__botones">
        <button v-if="forma === 'mano' && trazo.length" type="button" class="lau-boton" @click="trazo = []">Trazar de nuevo</button>
        <button type="button" class="lau-boton" :disabled="Boolean(ocupado)" @click="cambiar"><ion-icon :icon="imageOutline" aria-hidden="true" />Otra foto</button>
        <button type="button" class="lau-boton lau-boton--texto" @click="Object.assign(ajuste, ajustado())">Centrar</button>
      </div>
      <p class="lau-ayuda">Usá fotos tuyas o de quien te dio permiso. Cualquiera que visite tu perfil puede verlo.</p>
    </div>
  </DialogoLau>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline, imageOutline } from 'ionicons/icons'
import DialogoLau from './DialogoLau.vue'
import foro from '@/services/foroService'
import { elegirFoto, reducirFoto, tieneAlfa } from '@/utils/fotos'
import { saltar } from '@/utils/movimiento'
import { quitarFondo } from '@/utils/recorteFondo'
import { BORDES, EFECTOS, FORMAS, LADO, LIMITES, aLaFoto, abrirImagen, ajustado, cajaDe, componer, exportar } from '@/utils/stickerPropio'

const props = defineProps({ archivo: { type: File, required: true }, fondo: { type: String, default: '#8a2be2' } })
const emit = defineEmits(['cerrar', 'creado'])
const dialogo = ref(null), mesa = ref(null), salida = ref(null)
const forma = ref('circulo'), borde = ref('#ffffff'), efecto = ref('normal'), ocupado = ref(''), error = ref('')
const ajuste = reactive(ajustado())
const trazo = shallowRef([]), trazando = shallowRef([]) // el primero en medidas de la foto, el segundo en las del lienzo
const foto = shallowRef(null), recorte = shallowRef(null) // { img, marco }
let actual = props.archivo
const raton = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

const lista = computed(() => (forma.value === 'silueta' ? recorte.value : foto.value))
const faltaTrazo = computed(() => forma.value === 'mano' && !trazo.value.length)
const guia = computed(() => {
  if (ocupado.value === 'recortando') return 'Recortando en tu dispositivo. La primera vez descarga unos 4 MB.'
  if (!lista.value) return 'Abriendo tu foto…'
  return faltaTrazo.value ? `Rodeá ${raton ? '' : 'con el dedo '}lo que querés recortar.` : (raton ? 'Arrastrala para moverla y usá la rueda para acercarla.' : 'Un dedo la mueve; dos la acercan y la giran.')
})
const marco = computed(() => (forma.value === 'mano' && trazo.value.length ? cajaDe(trazo.value) : lista.value?.marco))
const estado = () => ({ fuente: lista.value.img, marco: marco.value, forma: forma.value, trazo: trazo.value, ajuste, borde: borde.value, efecto: faltaTrazo.value ? 'normal' : efecto.value })

let cuadro = 0
function pintar() {
  cancelAnimationFrame(cuadro)
  cuadro = requestAnimationFrame(() => { if (lista.value && salida.value) componer(salida.value, estado()) })
}
watch([lista, forma, borde, efecto, trazo, ajuste], pintar, { deep: false })
watch(ajuste, pintar)

async function abrir(archivo) {
  error.value = ''
  try {
    actual = archivo
    const conAlfa = await tieneAlfa(archivo) // ya viene recortada
    const nueva = await abrirImagen(archivo, conAlfa)
    soltar()
    foto.value = nueva
    if (conAlfa) { recorte.value = await abrirImagen(archivo, true); forma.value = 'silueta' }
    else if (forma.value === 'silueta') forma.value = 'circulo'
    trazo.value = []
    Object.assign(ajuste, ajustado())
    saltar(salida.value, { transform: 'scale(0.6) rotate(-8deg)', opacity: 0 })
  } catch {
    error.value = 'No pudimos abrir esa foto. Probá con otra.'
  }
}
async function cambiar() {
  try {
    const elegida = await elegirFoto()
    if (elegida) await abrir(await reducirFoto(elegida, 1200))
  } catch (e) {
    error.value = e.message
  }
}
async function darForma(id) {
  error.value = ''
  if (id === 'silueta' && !recorte.value) {
    ocupado.value = 'recortando'
    try {
      recorte.value = await abrirImagen(await quitarFondo(actual), true)
    } catch (e) {
      error.value = /^No encontramos/.test(e.message) ? 'No encontramos a una persona en la foto. Para objetos o mascotas, usá «A mano».' : /^(No |Este )/.test(e.message) ? e.message : 'No pudimos quitar el fondo. Probá con «A mano».'
      return
    } finally {
      ocupado.value = ''
    }
  }
  if (id === 'mano') trazo.value = []
  forma.value = id
  Object.assign(ajuste, ajustado())
  saltar(salida.value, { transform: 'scale(0.9, 1.08)', opacity: 1 })
}

/* ---- Dedos ---- uno mueve, dos acercan y giran; en «A mano», el primero traza */
const dedos = new Map()
const enLienzo = (e) => { const r = salida.value.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * LADO, y: ((e.clientY - r.top) / r.height) * LADO } }
const entre = (v, a, b) => Math.min(b, Math.max(a, v))
const acercar = (k) => (ajuste.escala = +entre(ajuste.escala * k, LIMITES.min, LIMITES.max).toFixed(3))
const correr = (dx, dy) => { ajuste.x = Math.round(entre(ajuste.x + dx, -LADO, LADO)); ajuste.y = Math.round(entre(ajuste.y + dy, -LADO, LADO)) }
function bajar(e) {
  if (!lista.value || dedos.size > 1) return
  try { mesa.value.setPointerCapture(e.pointerId) } catch { /* el puntero ya se soltó */ }
  dedos.set(e.pointerId, enLienzo(e))
  if (faltaTrazo.value) trazando.value = [enLienzo(e)]
}
function mover(e) {
  const antes = dedos.get(e.pointerId)
  if (!antes) return
  const p = enLienzo(e)
  if (faltaTrazo.value) {
    const u = trazando.value.at(-1)
    if (dedos.size === 1 && Math.hypot(p.x - u.x, p.y - u.y) > 5) trazando.value = [...trazando.value, p]
  } else if (dedos.size === 1) correr(p.x - antes.x, p.y - antes.y)
  else {
    const otro = [...dedos].find(([id]) => id !== e.pointerId)[1]
    acercar(Math.hypot(p.x - otro.x, p.y - otro.y) / Math.max(12, Math.hypot(antes.x - otro.x, antes.y - otro.y)))
    const vuelta = ((Math.atan2(p.y - otro.y, p.x - otro.x) - Math.atan2(antes.y - otro.y, antes.x - otro.x)) * 180) / Math.PI
    ajuste.giro = Math.round(((((ajuste.giro + vuelta + 180) % 360) + 360) % 360 - 180) * 10) / 10
    correr((p.x - antes.x) / 2, (p.y - antes.y) / 2)
  }
  dedos.set(e.pointerId, p)
}
function subir(e) {
  if (!dedos.delete(e.pointerId) || !trazando.value.length) return
  const puntos = trazando.value, caja = cajaDe(puntos)
  trazando.value = []
  if (caja.ancho < 40 || caja.alto < 40) { error.value = 'El trazo quedó muy chico. Rodeá la figura completa.'; return }
  error.value = ''
  trazo.value = puntos.map((p) => aLaFoto(p, { ajuste, marco: lista.value.marco, forma: 'mano' }))
  Object.assign(ajuste, ajustado())
  saltar(salida.value, { transform: 'scale(0.82) rotate(5deg)', opacity: 0.4 })
}
const rueda = (e) => { if (!faltaTrazo.value) acercar(Math.exp(-e.deltaY * 0.0016)) }
function teclas(e) {
  const paso = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]
  if (paso) correr(...paso)
  else if (e.key === '+') acercar(1.1)
  else if (e.key === '-') acercar(1 / 1.1)
  else return
  e.preventDefault()
}

async function guardar() {
  error.value = ''
  ocupado.value = 'guardando'
  try {
    componer(salida.value, estado())
    const nuevo = await foro.crearSticker(await exportar(salida.value))
    emit('creado', nuevo)
    dialogo.value.cerrar()
  } catch (e) {
    error.value = e.message
  } finally {
    ocupado.value = ''
  }
}
function soltar() {
  foto.value?.img.close()
  recorte.value?.img.close()
  foto.value = recorte.value = null
}
onMounted(() => abrir(props.archivo))
onBeforeUnmount(() => { cancelAnimationFrame(cuadro); soltar() })
defineExpose({ cerrar: () => dialogo.value.cerrar() })
</script>

<style scoped>
.taller { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 12px; }
.taller__mesa { position: relative; width: min(100%, 320px); aspect-ratio: 1; border-radius: var(--lau-r-3); background: var(--fondo); overflow: hidden; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
.taller__mesa:active { cursor: grabbing; }
.taller__mesa.es-trazo { cursor: crosshair; }
.taller__mesa:focus-visible { outline: 3px solid var(--lau-accion); outline-offset: 3px; }
.taller__mesa canvas { display: block; width: 100%; height: 100%; filter: drop-shadow(0 8px 10px rgba(11, 6, 28, 0.34)); }
.taller__trazo { position: absolute; inset: 0; pointer-events: none; }
.taller__trazo polyline { fill: rgba(255, 255, 255, 0.28); stroke: #fff; stroke-width: 6; stroke-dasharray: 2 12; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 2px #000); }
.taller__guia { margin: 0; min-height: 1.5em; color: var(--lau-tinta-2); text-align: center; }
.taller__fila { display: flex; gap: 8px; max-width: calc(100% + 32px); margin: 0 -16px; padding: 4px 16px; overflow-x: auto; scrollbar-width: none; }
.taller__fila .lau-chip { flex: none; }
.gota { flex: none; width: 44px; height: 44px; padding: 0; border: 5px solid var(--lau-superficie); border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px var(--lau-linea); cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.gota:active { transform: scale(0.88); }
.gota[aria-checked='true'] { box-shadow: 0 0 0 3px var(--lau-accion); }
.gota.es-nada { background: linear-gradient(to top right, transparent 46%, var(--lau-peligro) 47% 53%, transparent 54%) var(--lau-superficie-2); }
.taller__ajustes { width: 100%; max-width: 380px; margin: 0; padding: 0; border: 0; }
.taller__ajustes:disabled { opacity: 0.45; }
.taller__ajustes label { display: grid; grid-template-columns: 74px 1fr; align-items: center; min-height: 44px; }
.taller__ajustes input { width: 100%; height: 28px; accent-color: var(--lau-accion); }
.taller__botones { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.taller .lau-ayuda { max-width: 42ch; margin: 0; text-align: center; }
</style>
