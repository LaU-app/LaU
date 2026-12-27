<template>
  <article ref="tarjeta" class="product-card" :class="[`es-${forma}`, { 'esta-agotado': !product.is_available }]" :data-caja="`producto-${product.id}`" @click="abrir">
    <div class="product-thumb">
      <!-- Si el archivo ya no está en disco se ve el sticker de su categoría, no el alt del navegador -->
      <img v-if="cover && !broken" :src="cover" alt="" loading="lazy" @error="broken = true" />
      <span v-else class="product-thumb__vacio" :style="{ '--puesto': puesto.color }"><PiezaMercado :id="puesto.pieza" /></span>
      <span v-if="!product.is_available" class="sello">Agotado</span>
      <PrecioPapel class="product-price" :valor="product.price" :giro="giroDe(product.id)" :tamano="forma === 'normal' ? 'medio' : 'grande'" />
      <BotonFavorito v-if="!mio" class="product-fav" :producto="product" @cambio="emit('favorito', product, $event)" />
      <button v-if="!mio" type="button" class="product-add" :class="{ 'ya-esta': inCart }" :disabled="!product.is_available || inCart" :aria-label="inCart ? `${product.name} ya está en tu carrito` : `Agregar ${product.name} al carrito`" @click.stop="agregar">
        <ion-icon :icon="inCart ? checkmark : add" aria-hidden="true" />
      </button>
    </div>
    <div class="product-body">
      <h3><a :href="`/tabs/marketplace/product/${product.id}`" @click.prevent.stop="abrir">{{ product.name }}</a></h3>
      <p class="product-meta"><img v-if="product.store?.logo_url" :src="product.store.logo_url" alt="" width="24" height="24" loading="lazy" /><Retrato v-else-if="product.user" :user="product.user" :lado="24" redondo /><span>{{ meta }}</span></p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add, checkmark } from 'ionicons/icons'
import Retrato from '@/components/lau/Retrato.vue'
import BotonFavorito from './BotonFavorito.vue'
import PiezaMercado from './PiezaMercado.vue'
import PrecioPapel from './PrecioPapel.vue'
import { cart } from '@/utils/useCart'
import { recordarCaja } from '@/utils/movimiento'
import { puestoDe } from '@/utils/mercado/piezas'
import { ESTADOS, giroDe, lugarDe, nombreCorto } from '@/utils/mercado/textos'
import { useSesion } from '@/utils/useSesion'
import type { Product } from '@/types/marketplace'

/** normal: una columna · ancha: toda la fila en el teléfono · grande: dos por dos en escritorio */
const props = withDefaults(defineProps<{ product: Product; forma?: 'normal' | 'ancha' | 'grande' }>(), { forma: 'normal' })
const emit = defineEmits<{ (e: 'open', p: Product): void; (e: 'add', p: Product, origen: Element | null): void; (e: 'favorito', p: Product, guardado: boolean): void }>()
const tarjeta = ref<HTMLElement | null>(null)
const sesion = useSesion()
const mio = computed(() => Boolean(sesion.user) && Number((sesion.user as unknown as { id: number })?.id) === props.product.user_id)
const cover = computed(() => props.product.images?.[0]?.url ?? null)
const broken = ref(false)
watch(cover, () => { broken.value = false })
const puesto = computed(() => puestoDe(props.product.category))
const inCart = computed(() => cart.has(props.product.id))
const meta = computed(() => {
  const p = props.product, quien = p.store?.name || (p.user ? nombreCorto(p.user.name) : '')
  return [props.forma === 'normal' ? quien : [quien, p.condition && ESTADOS[p.condition]].filter(Boolean).join(' · '), lugarDe(p)].filter(Boolean).join(' · ')
})
const foto = () => tarjeta.value?.querySelector('.product-thumb') ?? null
function abrir() {
  recordarCaja(tarjeta.value, `producto-${props.product.id}`)
  emit('open', props.product)
}
/** La foto vuela hasta el carrito que esté a la vista: la manda quien escucha */
const agregar = () => emit('add', props.product, foto())
</script>

<style scoped>
.product-card { position: relative; display: flex; flex-direction: column; gap: 14px; min-width: 0; cursor: pointer; }
.product-thumb { position: relative; aspect-ratio: 4 / 4.6; border-radius: 24px; background: var(--lau-superficie-2); }
.product-thumb > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; transition: transform 420ms var(--lau-asiento); }
.product-thumb__vacio { display: grid; place-items: center; width: 100%; height: 100%; border-radius: inherit; background: color-mix(in srgb, var(--puesto) 20%, var(--lau-superficie)); }
.product-thumb__vacio .pieza-mercado { width: 46%; rotate: -8deg; }
/* Se sale de la foto por abajo y por la izquierda, como colgada de la mercadería */
.product-price { position: absolute; left: -6px; bottom: -10px; z-index: 2; }
.product-fav { position: absolute; right: 2px; top: 2px; z-index: 2; }
.product-add { position: absolute; right: 8px; bottom: 8px; z-index: 2; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--lau-marca); color: var(--lau-sobre-marca); font-size: 1.625rem; box-shadow: 0 4px 12px rgba(11, 6, 28, 0.32); cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.product-add:active { transform: scale(0.86); }
.product-add.ya-esta { background: #0b7a48; }
.product-add:disabled { cursor: default; }
.product-body { display: grid; gap: 5px; min-width: 0; padding-inline: 2px; }
.product-body h3 { font-size: 1.0625rem; line-height: 1.24; }
.product-body a { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; color: inherit; text-decoration: none; overflow-wrap: anywhere; }
.product-meta { display: flex; align-items: center; gap: 7px; min-width: 0; margin: 0; color: var(--lau-tinta-2); font-size: 0.875rem; line-height: 1.3; }
.product-meta > img { flex: none; border-radius: 8px; object-fit: cover; }
.product-meta span:last-child { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.es-ancha { grid-column: 1 / -1; } .es-ancha .product-thumb { aspect-ratio: 16 / 11; }
.es-grande { grid-column: span 2; grid-row: span 2; } .es-grande .product-thumb { flex: 1; aspect-ratio: auto; min-height: 420px; } .es-grande .product-thumb__vacio { position: absolute; inset: 0; }
.es-ancha h3, .es-grande h3 { font-size: 1.375rem; }
.es-ancha .product-price, .es-grande .product-price { left: -8px; bottom: -14px; }
.esta-agotado .product-thumb img { filter: grayscale(1); opacity: 0.55; }
.esta-agotado .product-add { display: none; }
.sello { position: absolute; left: 50%; top: 44%; padding: 4px 14px; border: 3px solid #b3261e; border-radius: 10px; background: rgba(255, 253, 245, 0.92); color: #b3261e; font-family: var(--lau-marquesina); font-size: 1.125rem; transform: translate(-50%, -50%) rotate(-12deg); }
@media (hover: hover) {
  .product-card:hover .product-thumb img { transform: scale(1.025) rotate(-0.8deg); }
  .product-card:hover .product-price { transform: rotate(calc(var(--giro) * -1.6)); }
}
</style>
