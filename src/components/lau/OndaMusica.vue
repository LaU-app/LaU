<template>
  <!-- Avance de la canción: el agua de LaU, del color de la carátula. Se mueve con la música y se duerme al pausar. -->
  <span ref="caja" class="onda" aria-hidden="true"><canvas ref="lienzo" /></span>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { movimientoReducido } from '@/utils/movimiento'
import { VACIA, avanzar, crearOla, pintar } from '@/utils/olas'
import { avanceReal } from '@/utils/reproductor'
import { crearOido, crudo } from '@/utils/ritmo'

const props = defineProps({ progreso: { type: Number, default: 0 }, sonando: Boolean, rgb: { type: String, default: '138, 43, 226' } })
const caja = ref(null), lienzo = ref(null)
const quieto = movimientoReducido()
// Si la canción ya venía sonando (de la tarjeta a la píldora), el agua aparece donde iba; si recién empieza, entra desde el borde
const ola = crearOla(props.progreso > 0.02 ? props.progreso : VACIA, props.sonando)
/** Sonando manda el audio; en pausa, donde quedó; sin empezar o terminada, no hay agua */
const destino = () => (props.sonando ? avanceReal() : props.progreso || VACIA)
const oido = crearOido()
let ctx = null, ancho = 0, alto = 0, cuadro = 0, antes = 0, aLaVista = true, tono = null, mirador = null, medidor = null

/** El color de la carátula llega un instante después: el agua cambia de a poco */
function color(parte) {
  const meta = props.rgb.split(',').map(Number)
  tono = tono ? tono.map((v, i) => v + (meta[i] - v) * parte) : meta
  return tono.map(Math.round).join(', ')
}
function paso(ahora) {
  const dt = Math.min(0.04, (ahora - antes) / 1000)
  antes = ahora
  const sigue = avanzar(ola, dt, { nivel: destino(), sonando: props.sonando, fuerza: oido(crudo(ahora / 1000), dt), ancho, alto })
  pintar(ctx, ola, ancho, alto, color(Math.min(1, dt * 5)))
  cuadro = sigue && aLaVista ? requestAnimationFrame(paso) : 0
}
function despertar() {
  if (!ctx || !ancho) return
  if (quieto) { ola.nivel = destino(); ola.calma = 1; return pintar(ctx, ola, ancho, alto, color(1)) }
  if (cuadro || !aLaVista) return
  antes = performance.now() - 16
  cuadro = requestAnimationFrame(paso)
}
function medir() {
  const W = caja.value?.clientWidth, H = caja.value?.clientHeight
  if (!W || !H || !ctx) return
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  [ancho, alto] = [W, H]
  Object.assign(lienzo.value, { width: Math.round(W * dpr), height: Math.round(H * dpr) })
  pintar(ctx, ola, ancho, alto, color(0))
  despertar()
}
onMounted(() => {
  ctx = lienzo.value.getContext('2d')
  lienzo.value.addEventListener('contextrestored', medir)
  medir()
  if (typeof ResizeObserver !== 'undefined') (medidor = new ResizeObserver(medir)).observe(caja.value)
  if (typeof IntersectionObserver !== 'undefined') (mirador = new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; if (aLaVista) despertar() })).observe(caja.value)
})
watch(() => [props.sonando, props.progreso, props.rgb], despertar)
onBeforeUnmount(() => { cancelAnimationFrame(cuadro); mirador?.disconnect(); medidor?.disconnect() })
</script>

<style scoped>
.onda { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
.onda canvas { display: block; width: 100%; height: 100%; }
</style>
