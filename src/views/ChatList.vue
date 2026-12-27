<template>
  <ion-page>
    <div class="mensajeria">
      <BandejaChat class="mensajeria__bandeja" />
      <div v-if="!esMovil" class="mensajeria__vacio"><EstadoVacio titulo="Elegí una conversación" texto="O escribile a alguien desde su perfil." pieza="libreta" /></div>
    </div>
  </ion-page>
</template>

<script setup>
import { IonPage, onIonViewWillEnter } from '@ionic/vue'
import BandejaChat from '@/components/lau/BandejaChat.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import { cargarBandeja, conectarChat } from '@/utils/useChat'
import { useTamano } from '@/utils/useTamano'

const { esMovil } = useTamano()
let entro = false
onIonViewWillEnter(() => {
  conectarChat()
  if (entro) cargarBandeja()
  entro = true
})
</script>
