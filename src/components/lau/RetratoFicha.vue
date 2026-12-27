<template>
  <!--
    Retrato de la ficha. La silueta (foto recortada o retrato 2D) se apoya en una base redondeada, con contorno
    blanco continuo de 5 px y sombra de contacto. Una foto con fondo usa la misma forma como marco.
    La posición sale de utils/encuadre.js, igual que en las miniaturas.
  -->
  <span class="retrato-ficha" role="img" :aria-label="`Retrato de ${persona?.name || 'esta persona'}`" data-retrato>
  <svg viewBox="-8 -8 216 262" aria-hidden="true">
    <defs>
      <clipPath :id="`${uid}-base`"><path :d="imagen.esAvatar ? (amplio ? 'M-58-90H258V198a36 36 0 0 1-36 36H-22a36 36 0 0 1-36-36z' : 'M-8-90H208V198a36 36 0 0 1-36 36H28a36 36 0 0 1-36-36z') : silueta ? 'M0-60H200V198a36 36 0 0 1-36 36H36a36 36 0 0 1-36-36z' : 'M36 26H164a36 36 0 0 1 36 36V198a36 36 0 0 1-36 36H36a36 36 0 0 1-36-36V62a36 36 0 0 1 36-36z'" /></clipPath>
      <filter :id="`${uid}-contorno`" x="-10%" y="-10%" width="120%" height="124%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="grueso" />
        <feGaussianBlur in="grueso" stdDeviation="1.1" result="suave" />
        <feComponentTransfer in="suave" result="borde"><feFuncA type="linear" slope="6" intercept="-2.2" /></feComponentTransfer>
        <feFlood flood-color="#ffffff" /><feComposite in2="borde" operator="in" result="blanco" />
        <feGaussianBlur in="borde" stdDeviation="5" result="difusa" /><feOffset in="difusa" dy="7" result="caida" />
        <feFlood flood-color="#1c0a33" flood-opacity="0.32" /><feComposite in2="caida" operator="in" result="sombra" />
        <feMerge><feMergeNode in="sombra" /><feMergeNode in="blanco" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    <g :filter="`url(#${uid}-contorno)`">
      <g :clip-path="`url(#${uid}-base)`">
        <rect v-if="!silueta" x="0" y="26" width="200" height="208" fill="#e9dcfb" />
        <image :href="imagen.src" :x="lugar.x" :y="lugar.y" :width="lugar.ancho" :height="lugar.alto" preserveAspectRatio="none" @error="fallo = !imagen.esAvatar" />
      </g>
    </g>
  </svg>
  <!-- Los ojos van en su propia capa: miran a quien toca la pantalla y parpadean sin volver a calcular el contorno -->
  <svg v-if="ojos" class="ojos-vivos" viewBox="-8 -8 216 262" aria-hidden="true"><svg ref="mirada" :x="lugar.x" :y="lugar.y" :width="lugar.ancho" :height="lugar.alto" viewBox="0 0 1000 1000" v-html="ojos" /></svg>
  </span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { dibujar } from '@/utils/avatar/dibujo'
import { useMirada } from '@/utils/avatar/mirada'
import { posicion } from '@/utils/encuadre'
import { imagenDe } from '@/utils/usuario'

/** amplio deja que el pelo pase los lados del marco. src y retrato permiten previsualizar en el editor; sin ellos se usan los de la persona */
const props = defineProps({ amplio: Boolean, gesto: { type: Object, default: null }, persona: { type: Object, default: null }, src: { type: String, default: null }, retrato: { type: Object, default: null } })
const uid = `rf${Math.random().toString(36).slice(2, 8)}`
const fallo = ref(false)
const imagen = computed(() => (props.src && !fallo.value ? { src: props.src, retrato: props.retrato } : imagenDe(props.persona, { fallo: fallo.value, silueta: true, gesto: props.gesto })))
const silueta = computed(() => imagen.value.retrato?.modo === 'recorte')
const proporcion = ref(1)
watch(() => props.src ?? props.persona?.imagen_url, () => (fallo.value = false))
watch(() => imagen.value.src, (src) => {
  if (typeof Image === 'undefined') return
  const img = new Image()
  img.onload = () => src === imagen.value.src && (proporcion.value = img.naturalWidth / img.naturalHeight || 1)
  img.src = src
}, { immediate: true })
// El avatar se apoya en la base con el pelo desbordando el marco; amplio: donde hay lugar a los lados (el rincón del perfil)
const lugar = computed(() => {
  if (!imagen.value.esAvatar) return posicion(imagen.value.retrato, proporcion.value)
  const lado = props.amplio ? 312 : 226
  return { x: 100 - lado / 2, y: 236 - lado, ancho: lado, alto: lado }
})
const ojos = computed(() => (imagen.value.rasgos ? dibujar(imagen.value.rasgos).ojos : ''))
const mirada = ref(null)
useMirada(mirada, ojos)
</script>

<style scoped>
.retrato-ficha { position: relative; display: block; width: 100%; aspect-ratio: 216 / 262; }
.retrato-ficha > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.retrato-ficha > .ojos-vivos { pointer-events: none; will-change: transform; }
.ojos-vivos :deep(.parpado) { transform: scaleY(0); transform-box: fill-box; transform-origin: 50% 0; animation: parpadeo 5.2s linear infinite; }
@keyframes parpadeo { 0%, 92%, 100% { transform: scaleY(0); } 94%, 96% { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) { .ojos-vivos :deep(.parpado) { animation: none; } }
</style>
