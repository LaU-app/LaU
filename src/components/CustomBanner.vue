<template>
  <DialogoLau v-if="isOpen" ref="dialogo" :titulo="banner?.title || banner?.titulo || title || 'Aviso de LaU'" :ancho="460" @cerrar="terminar">
    <div class="anuncio">
      <img v-if="imagen" :src="imagen" alt="" />
      <p>{{ banner?.content || banner?.message || banner?.contenido || message }}</p>
      <button type="button" class="lau-boton lau-boton--primario lau-boton--ancho" @click="aceptar">{{ banner?.action_text || confirmText }}</button>
    </div>
  </DialogoLau>
</template>

<script setup>
/** Aviso que publica el equipo de LaU (GET /banners/active). Cerrar o aceptar lo marca como visto. */
import { computed, ref } from 'vue'
import DialogoLau from './lau/DialogoLau.vue'
import { getFullImageUrl } from '@/utils/imageUtils'

const props = defineProps({ isOpen: { type: Boolean, required: true }, banner: { type: Object, default: null }, title: { type: String, default: '' }, message: { type: String, default: '' }, confirmText: { type: String, default: 'Entendido' } })
const emit = defineEmits(['confirm', 'cancel'])
const dialogo = ref(null)
const imagen = computed(() => (props.banner?.image_url ? getFullImageUrl(props.banner.image_url) : null))
let acepto = false
function aceptar() {
  acepto = true
  dialogo.value.cerrar()
}
const terminar = () => emit(acepto ? 'confirm' : 'cancel', props.banner)
</script>

<style scoped>
.anuncio { display: grid; gap: 16px; }
.anuncio p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.anuncio img { width: 100%; max-height: 260px; object-fit: contain; border-radius: var(--lau-r-2); }
</style>
