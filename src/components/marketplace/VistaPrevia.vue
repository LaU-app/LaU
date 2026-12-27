<template>
  <!-- Así se va a ver en el mercadito: cambia mientras se escribe -->
  <figure class="previa" :style="{ '--puesto': puesto.color }">
    <span class="previa__foto"><Transition name="previa-foto"><img v-if="foto" :key="foto" :src="foto" alt="" /><PiezaMercado v-else :id="puesto.pieza" :key="puesto.pieza" /></Transition>
      <span ref="papel" class="previa__precio"><PrecioPapel :valor="precio || 0" :giro="-6" :texto="precio ? undefined : '$ ?'" :class="{ 'sin-precio': !precio }" /></span></span>
    <figcaption><strong :class="{ vacio: !nombre.trim() }">{{ nombre.trim() || 'Acá va el título' }}</strong><span><Retrato v-if="yo" :user="yo" :lado="24" redondo /><em>{{ [nombreCorto(yo?.name), lugar.trim()].filter(Boolean).join(' · ') }}</em></span></figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Retrato from '@/components/lau/Retrato.vue'
import PiezaMercado from './PiezaMercado.vue'
import PrecioPapel from './PrecioPapel.vue'
import { puestoDe } from '@/utils/mercado/piezas'
import { nombreCorto } from '@/utils/mercado/textos'
import { animar } from '@/utils/movimiento'
import { useSesion } from '@/utils/useSesion'
import type { MarketplaceUser, ProductCategory } from '@/types/marketplace'

const props = defineProps<{ foto: string | null; nombre: string; precio: number; lugar: string; categoria: ProductCategory | null }>()
const sesion = useSesion()
const yo = computed(() => sesion.user as unknown as MarketplaceUser | null)
const puesto = computed(() => puestoDe(props.categoria))
const papel = ref<HTMLElement | null>(null)
watch(() => props.precio, () => animar(papel.value, [0, 11, -8, 5, -2, 0].map((g) => ({ rotate: `${g}deg` })), { duration: 900, easing: 'ease-in-out' }))
</script>

<style scoped>
.previa { display: flex; align-items: center; gap: 22px; margin: 0; padding: 14px 16px 18px 20px; border-radius: 26px; background: color-mix(in srgb, var(--puesto) 16%, var(--lau-superficie)); transition: background-color 360ms ease; }
.previa__foto { position: relative; flex: none; width: 92px; height: 104px; border-radius: 20px; background: var(--lau-superficie); rotate: -2deg; }
.previa__foto > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; } .previa__foto > .pieza-mercado { position: absolute; inset: 14px 16px 20px; width: 60px; }
.previa__precio { position: absolute; left: -12px; bottom: -10px; transform-origin: 12px 50%; } .sin-precio { opacity: 0.55; }
.previa figcaption { display: grid; gap: 7px; min-width: 0; } .previa strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-family: var(--lau-titular); font-weight: 650; font-size: 1.1875rem; line-height: 1.2; overflow-wrap: anywhere; } .previa .vacio { color: var(--lau-tinta-2); }
.previa figcaption > span { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--lau-tinta-2); font-size: 0.9375rem; } .previa em { overflow: hidden; font-style: normal; white-space: nowrap; text-overflow: ellipsis; }
.previa-foto-enter-active { transition: transform 460ms var(--lau-asiento), opacity 160ms ease; } .previa-foto-leave-active { transition: opacity 160ms ease; } .previa-foto-enter-from { opacity: 0; transform: scale(0.5) rotate(-16deg); } .previa-foto-leave-to { opacity: 0; }
</style>
