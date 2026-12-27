<template>
  <!-- Hoja que sube desde abajo en el teléfono y diálogo centrado en escritorio. Foco, Escape y atrás los maneja ion-modal -->
  <ion-modal ref="modal" class="es-modal" :is-open="abierta" v-bind="ancho ? {} : { breakpoints: [0, 1], initialBreakpoint: 1, handle: true }" @did-dismiss="terminar">
    <div class="estudio es-hoja" role="document">
      <div class="es-hoja__cabeza"><h2>{{ titulo }}</h2><button type="button" class="lau-icono" aria-label="Cerrar" @click="cerrar"><ion-icon :icon="close" aria-hidden="true" /></button></div>
      <div class="es-hoja__cuerpo"><slot /></div>
    </div>
  </ion-modal>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { IonIcon, IonModal } from '@ionic/vue'
import { close } from 'ionicons/icons'
import { useAncho } from '@/utils/estudio/pantalla'

defineProps<{ titulo: string }>()
const emit = defineEmits(['cerrar'])
const abierta = ref(true), ancho = useAncho(768)
const cerrar = () => { abierta.value = false }
const terminar = () => setTimeout(() => emit('cerrar'), 40)
defineExpose({ cerrar })
</script>
<style>
ion-modal.es-modal { --height: auto; --background: var(--lau-superficie); --border-radius: 28px 28px 0 0; --backdrop-opacity: 0.45; }
ion-modal.es-modal::part(handle) { background: var(--lau-linea-fuerte); opacity: 0.6; }
.es-hoja { display: flex; flex-direction: column; max-height: 86vh; color: var(--lau-tinta); }
.es-hoja__cabeza { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 22px 10px 6px 20px; }
.es-hoja__cabeza h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; line-height: 1.1; }
.es-hoja__cuerpo { overflow-y: auto; overscroll-behavior: contain; padding: 8px 20px calc(24px + env(safe-area-inset-bottom)); }
@media (min-width: 768px) { ion-modal.es-modal { --width: 480px; --max-height: calc(100vh - 48px); --border-radius: 28px; } .es-hoja__cabeza { padding: 22px 14px 6px 26px; } .es-hoja__cuerpo { padding: 8px 26px 28px; } }
</style>
