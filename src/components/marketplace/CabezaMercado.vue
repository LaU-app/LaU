<template>
  <!-- Cabeza de las pantallas de adentro: volver, un titular grande y un sticker que se sale del borde -->
  <header class="cabeza" :class="{ 'con-pieza': pieza }">
    <button v-if="volver" type="button" class="lau-icono cabeza__volver" aria-label="Volver" @click="atras"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
    <div><h1>{{ titulo }}</h1><p v-if="texto">{{ texto }}</p><slot /></div>
    <span v-if="pieza" ref="sticker" class="cabeza__pieza" aria-hidden="true"><PiezaMercado :id="pieza" /></span>
  </header>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { IonIcon, useIonRouter } from '@ionic/vue'
import { arrowBack } from 'ionicons/icons'
import PiezaMercado from './PiezaMercado.vue'
import { saltar } from '@/utils/movimiento'

const props = withDefaults(defineProps<{ titulo: string; texto?: string; pieza?: string; volver?: boolean | string }>(), { volver: false })
const sticker = ref<HTMLElement | null>(null)
const router = useIonRouter()
const atras = () => (router.canGoBack() ? router.back() : router.navigate(typeof props.volver === 'string' ? props.volver : '/tabs/marketplace', 'back', 'replace'))
onMounted(() => saltar(sticker.value, { transform: 'translateY(-90px) rotate(60deg) scale(0.4)', opacity: 0 }, { delay: 140 }))
</script>

<style scoped>
.cabeza { position: relative; display: flex; align-items: flex-start; gap: 4px; padding: 14px 0 20px; }
.cabeza__volver { margin: -3px 0 0 -10px; }
.cabeza h1 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 2.125rem; line-height: 1.06; letter-spacing: 0; overflow-wrap: anywhere; }
.cabeza p { max-width: 34ch; margin: 6px 0 0; color: var(--lau-tinta-2); line-height: 1.35; }
.con-pieza { min-height: 112px; } .con-pieza > div { padding-right: 104px; }
.cabeza__pieza { position: absolute; z-index: 1; right: -2px; top: 0; width: 98px; rotate: 9deg; pointer-events: none; }
@media (min-width: 768px) { .cabeza { padding: 10px 0 26px; } .con-pieza { min-height: 128px; } .cabeza h1 { font-size: 2.75rem; } .con-pieza > div { padding-right: 150px; } .cabeza__pieza { right: 12px; top: -10px; width: 128px; } }
</style>
