<template>
  <ion-page>
    <a class="solo-lector" href="#contenido" @click.prevent="irAlContenido">Saltar al contenido</a>
    <div class="marco">
      <NavLateral v-if="!esMovil" />
      <main id="contenido" ref="centro" class="marco__centro" tabindex="-1">
        <ion-tabs :class="{ 'con-barra': conBarra, 'con-mini': conMini }">
          <ion-router-outlet />
          <BarraInferior v-if="conBarra" />
        </ion-tabs>
        <MiniReproductor @cambio="conMini = $event" />
      </main>
    </div>
    <EditorHilo v-if="sesion.autenticado" />
  </ion-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IonPage, IonRouterOutlet, IonTabs } from '@ionic/vue'
import BarraInferior from '@/components/lau/BarraInferior.vue'
import NavLateral from '@/components/lau/NavLateral.vue'
import MiniReproductor from '@/components/lau/MiniReproductor.vue'
import EditorHilo from '@/components/lau/EditorHilo.vue'
import { iniciarContadores, refrescarContadores } from '@/utils/useContadores'
import { sincronizarSesion, useSesion } from '@/utils/useSesion'
import { conectarChat } from '@/utils/useChat'
import { AuthService } from '@/services/auth'
import { useTamano } from '@/utils/useTamano'

const route = useRoute()
const sesion = useSesion()
const { esMovil } = useTamano()
const centro = ref(null)
const conMini = ref(false)
const conBarra = computed(() => esMovil.value && sesion.autenticado)

const irAlContenido = () => (centro.value?.querySelector('.ion-page:not(.ion-page-hidden) :is(h1, [data-foco])') ?? centro.value)?.focus()

// Entrar, salir y volver de una conversación también se notan al navegar
watch(() => route.path, (_ruta, antes) => {
  sincronizarSesion()
  if (antes?.startsWith('/tabs/chat/')) refrescarContadores()
})
onMounted(() => {
  iniciarContadores()
  if (!sesion.autenticado) return
  conectarChat() // mensajes en vivo en cualquier pantalla
  AuthService.fetchProfile().catch(() => {}) // valida el token y trae universidad, carrera y retrato
})
</script>

<style scoped>
/* Navegación 220 + 24 + lectura 720 + 24 + contexto 280 = 1268, centrado en pantallas anchas */
.marco { position: relative; display: flex; width: 100%; height: 100%; background: var(--lau-papel); }
.marco__centro { position: relative; flex: 1; min-width: 0; outline: none; }
@media (min-width: 768px) { .marco { padding-left: 8px; } .marco__centro { border-left: 1px solid var(--lau-linea); } }
@media (min-width: 1100px) { .marco { padding-left: max(20px, calc((100vw - 1292px) / 2)); } .marco__centro { margin-left: 20px; } }
</style>
