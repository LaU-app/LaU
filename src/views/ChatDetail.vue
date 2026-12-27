<template>
  <ion-page>
    <div class="mensajeria">
      <BandejaChat v-if="!esMovil" class="mensajeria__bandeja" :activa="id" />
      <ConversacionChat :id="id" ref="charla" />
    </div>
  </ion-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { IonPage, onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue'
import BandejaChat from '@/components/lau/BandejaChat.vue'
import ConversacionChat from '@/components/lau/ConversacionChat.vue'
import { conectarChat } from '@/utils/useChat'
import { useTamano } from '@/utils/useTamano'

const id = Number(useRoute().params.id) // cada página pertenece a una conversación
const { esMovil } = useTamano()
const charla = ref(null)
onMounted(conectarChat)
// Fuera de pantalla la conversación no marca mensajes como vistos ni recibe eventos
onIonViewWillEnter(() => charla.value?.entrar())
onIonViewWillLeave(() => charla.value?.salir())
</script>
