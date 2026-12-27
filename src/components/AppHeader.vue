<template>
  <!-- Cabecera móvil. En tablet y escritorio la navegación lateral ya ofrece lo mismo. -->
  <ion-header v-if="esMovil" class="ion-no-border cabecera">
    <div class="cabecera__fila">
      <router-link class="cabecera__logo" to="/tabs/tab1" aria-label="LaU, ir a Inicio"><LauLogo :alto="40" /></router-link>
      <div v-if="sesion.autenticado" class="cabecera__acciones">
        <button type="button" class="lau-icono" aria-label="Buscar" @click="ir(FORO[1])"><ion-icon :icon="searchOutline" aria-hidden="true" /></button>
        <button type="button" class="lau-icono" :aria-label="`Estudio${modulo === 'estudio' ? ', sección actual' : ''}`" @click="ir(ESTUDIO[0])"><ion-icon :icon="bookOutline" aria-hidden="true" /></button>
        <button type="button" class="lau-icono" :aria-label="insignia('carrito') ? `Marketplace, ${insignia('carrito')} en el carrito` : 'Marketplace'" @click="ir(TIENDA[0])">
          <ion-icon :icon="bagHandleOutline" aria-hidden="true" /><span v-if="insignia('carrito')" class="lau-contador" aria-hidden="true">{{ insignia('carrito') }}</span>
        </button>
        <button type="button" class="lau-icono" :aria-label="insignia('avisos') ? `Avisos, ${insignia('avisos')} sin leer` : 'Avisos'" @click="ir(AVISOS)">
          <ion-icon :icon="notificationsOutline" aria-hidden="true" /><span v-if="insignia('avisos')" class="lau-contador" aria-hidden="true">{{ insignia('avisos') > 99 ? '99+' : insignia('avisos') }}</span>
        </button>
      </div>
      <router-link v-else class="lau-boton lau-boton--primario" to="/login">Entrar</router-link>
    </div>
  </ion-header>
</template>

<script setup>
import { computed } from 'vue'
import { IonHeader, IonIcon } from '@ionic/vue'
import { bagHandleOutline, bookOutline, notificationsOutline, searchOutline } from 'ionicons/icons'
import LauLogo from './lau/LauLogo.vue'
import { AVISOS, ESTUDIO, FORO, TIENDA, useNavegacion } from '@/utils/useNavegacion'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'

const { estado, insignia, ir } = useNavegacion()
const modulo = computed(() => estado.value.modulo)
const sesion = useSesion()
const { esMovil } = useTamano()
</script>

<style scoped>
.cabecera { background: var(--lau-papel); padding-top: var(--ion-safe-area-top, 0px); }
.cabecera__fila { display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: 4px 8px 4px 16px; }
.cabecera__logo { display: grid; place-items: center; min-width: 44px; min-height: 44px; }
.cabecera__acciones { display: flex; }
.lau-icono { position: relative; }
.lau-icono .lau-contador { position: absolute; top: 2px; right: 0; }
</style>
