<template>
  <ion-header class="ion-no-border pagina" :class="{ 'pagina--limpia': sinLinea }">
    <div class="pagina__fila">
      <button v-if="volver" type="button" class="lau-icono" aria-label="Volver" @click="regresar"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
      <div class="pagina__titulo"><slot name="titulo"><h1 tabindex="-1">{{ titulo }}</h1></slot></div>
      <div class="pagina__acciones"><slot name="acciones" /></div>
    </div>
    <slot />
  </ion-header>
</template>

<script setup>
import { IonHeader, IonIcon, useIonRouter } from '@ionic/vue'
import { arrowBack } from 'ionicons/icons'

const props = defineProps({ titulo: { type: String, default: '' }, volver: Boolean, respaldo: { type: String, default: '/tabs/tab1' }, sinLinea: Boolean })
const ionRouter = useIonRouter()
const regresar = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate(props.respaldo, 'back', 'replace'))
defineExpose({ regresar })
</script>

<style scoped>
.pagina { background: var(--lau-papel); padding-top: var(--ion-safe-area-top, 0px); border-bottom: 1px solid var(--lau-linea); }
.pagina--limpia { border-bottom-color: transparent; }
.pagina__fila { display: flex; align-items: center; gap: 4px; min-height: 56px; padding: 4px 8px 4px 16px; }
.pagina__fila:has(> .lau-icono:first-child) { padding-left: 6px; }
.pagina__titulo { flex: 1; min-width: 0; }
.pagina__titulo h1 { font-size: 1.375rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; outline: none; }
.pagina__acciones { display: flex; align-items: center; flex: none; }
@media (min-width: 768px) { .pagina__fila { padding-inline: 24px; min-height: 64px; } .pagina__fila:has(> .lau-icono:first-child) { padding-left: 14px; } }
</style>
