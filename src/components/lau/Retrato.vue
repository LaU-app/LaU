<template>
  <!-- Miniatura de una persona. Misma foto y mismo encuadre que su ficha; sin foto, su retrato 2D. -->
  <span class="retrato" :class="[{ 'es-recorte': imagen.retrato?.modo === 'recorte', 'es-redondo': redondo }]" :style="{ '--lado': `${lado}px`, background: imagen.fondo ?? tono }" data-retrato>
    <img :key="imagen.src" ref="img" :src="imagen.src" alt="" :style="estilo" :class="{ lista }" :loading="lado > 60 ? 'eager' : 'lazy'" decoding="async" @load="medir" @error="fallo = !imagen.esAvatar" />
  </span>
</template>

<script>
/* Proporción de las imágenes que ya se mostraron: al repetirse, aparecen encuadradas desde el primer cuadro */
const MEDIDAS = new Map()
</script>
<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { estiloMiniatura } from '@/utils/encuadre'
import { imagenDe, tonoSuave } from '@/utils/usuario'
import { personaActual } from '@/utils/useSesion'

const props = defineProps({ user: { type: Object, default: null }, lado: { type: Number, default: 40 }, redondo: Boolean })
const img = ref(null)
const fallo = ref(false)
const lista = ref(false)
const proporcion = ref(1)
const persona = computed(() => personaActual(props.user))
const imagen = computed(() => imagenDe(persona.value, { fallo: fallo.value }))
// Detrás de una foto recortada, el tono de la persona
const tono = computed(() => (imagen.value.retrato?.modo === 'recorte' ? tonoSuave(persona.value) : undefined))
const estilo = computed(() => estiloMiniatura(imagen.value.retrato, proporcion.value))

// La posición depende de la proporción real: la foto se muestra ya encuadrada, sin saltos
function medir() {
  const { naturalWidth: w, naturalHeight: h } = img.value ?? {}
  if (!w) return
  proporcion.value = w / h
  MEDIDAS.set(imagen.value.src, w / h)
  lista.value = true
}
onMounted(() => img.value?.complete && medir())
watch(() => persona.value?.imagen_url, () => (fallo.value = false))
watch(() => imagen.value.src, (src) => {
  if (MEDIDAS.has(src)) proporcion.value = MEDIDAS.get(src)
  lista.value = MEDIDAS.has(src)
}, { immediate: true })
</script>

<style scoped>
.retrato { position: relative; display: inline-block; flex: none; width: var(--lado); height: var(--lado); border-radius: 32%; overflow: hidden; background: var(--lau-superficie-2); vertical-align: middle; }
.retrato::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(var(--lau-tinta-rgb), 0.08); }
.es-redondo { border-radius: 50%; }
/* Fondo discreto detrás de la transparencia */
.es-recorte { background: var(--lau-retrato-fondo); }
.retrato img { position: absolute; max-width: none; opacity: 0; transition: opacity 140ms ease; }
.retrato img.lista { opacity: 1; }
</style>
