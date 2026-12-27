<template>
  <!-- Diálogo base: pantalla completa en móvil, centrado en escritorio. Foco, Escape y botón atrás los maneja ion-modal. -->
  <ion-modal class="dialogo-lau" :is-open="abierto" :style="{ '--ancho-dialogo': `${ancho}px` }" :can-dismiss="puedeCerrar" @did-dismiss="terminar">
    <ion-page role="document">
      <ion-header class="ion-no-border"><div class="dialogo-lau__cabeza"><button type="button" class="lau-icono" aria-label="Cerrar" @click="cerrar"><ion-icon :icon="close" aria-hidden="true" /></button><h2>{{ titulo }}</h2><slot name="accion" /></div></ion-header>
      <ion-content><div class="dialogo-lau__cuerpo"><slot /></div></ion-content>
    </ion-page>
  </ion-modal>
</template>

<script setup>
import { ref } from 'vue'
import { IonContent, IonHeader, IonIcon, IonModal, IonPage } from '@ionic/vue'
import { close } from 'ionicons/icons'

defineProps({ titulo: { type: String, required: true }, ancho: { type: Number, default: 560 }, puedeCerrar: { type: [Boolean, Function], default: true } })
const emit = defineEmits(['cerrar'])
const abierto = ref(true)
const cerrar = () => (abierto.value = false)
// ion-modal todavía mueve su contenido al terminar: el padre lo desmonta un instante después
const terminar = () => setTimeout(() => emit('cerrar'), 40)
defineExpose({ cerrar })
</script>

<style>
ion-modal.dialogo-lau { --background: var(--lau-superficie); --height: 100%; }
ion-modal.dialogo-lau ion-content { --background: var(--lau-superficie); --padding-bottom: 0 !important; }
.dialogo-lau__cabeza { display: flex; align-items: center; gap: 4px; min-height: 60px; padding: calc(6px + var(--ion-safe-area-top, 0px)) 12px 6px 6px; border-bottom: 1px solid var(--lau-linea); background: var(--lau-superficie); }
.dialogo-lau__cabeza h2 { flex: 1; min-width: 0; font-size: 1.25rem; }
.dialogo-lau__cuerpo { padding: 16px 16px calc(24px + env(safe-area-inset-bottom)); }
@media (min-width: 768px) { ion-modal.dialogo-lau { --width: min(var(--ancho-dialogo), calc(100vw - 48px)); --height: min(720px, calc(100vh - 48px)); --border-radius: var(--lau-r-3); --backdrop-opacity: 0.5; } .dialogo-lau__cuerpo { padding: 20px 24px 28px; } }
</style>
