<template>
  <ion-page class="market-ui detalle-page" :style="{ '--puesto': puesto.color }">
    <AppHeader />
    <ion-content>
      <main class="mercado detalle">
        <div v-if="error" class="detalle__error">
          <button type="button" class="lau-icono" aria-label="Volver" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
          <VacioMercado pieza="caja" :titulo="perdido ? 'Ya no está en el puesto' : 'No abrió'" :texto="perdido ? 'Lo vendieron, lo pausaron o lo retiraron.' : error" :accion="perdido ? 'Ver qué más hay' : 'Reintentar'" @accion="perdido ? router.push('/tabs/marketplace') : load()" />
        </div>
        <div v-else-if="loading && !product" class="detalle__dos" role="status"><span class="solo-lector">Cargando producto</span><span class="lau-esqueleto detalle__hueco" /><span class="lau-esqueleto detalle__hueco es-texto" /></div>

        <template v-if="product && !error">
          <div class="detalle__dos">
            <div class="detalle__foto">
              <GaleriaProducto :fotos="product.images ?? []" :nombre="product.name" :pieza="puesto.pieza" :agotado="!product.is_available">
                <div class="detalle__botones">
                  <button type="button" aria-label="Volver" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
                  <span />
                  <button type="button" aria-label="Compartir" @click="compartirProducto(product)"><ion-icon :icon="shareSocialOutline" aria-hidden="true" /></button>
                  <button v-if="mine" type="button" aria-label="Editar producto" @click="edit"><ion-icon :icon="createOutline" aria-hidden="true" /></button>
                  <BotonFavorito v-else :producto="product" @cambio="(si) => (guardaron = Math.max(0, guardaron + (si ? 1 : -1)))" />
                </div>
                <PrecioPapel ref="etiqueta" class="detalle__precio" :valor="product.price" :giro="-5" tamano="grande" />
              </GaleriaProducto>
            </div>

            <div class="detalle__datos">
              <h1>{{ product.name }}</h1>
              <ul class="detalle__fichas">
                <li v-if="product.category"><PiezaMercado :id="puesto.pieza" />{{ product.category.name }}</li>
                <li v-if="product.condition">{{ ESTADOS[product.condition] }}</li>
                <li v-if="product.is_available" :class="{ 'es-poco': product.stock <= 3 }">{{ product.stock === 1 ? 'Queda uno' : `Quedan ${product.stock}` }}</li>
                <li v-if="guardaron">{{ guardaron === 1 ? 'Lo guardó una persona' : `Lo guardaron ${guardaron} personas` }}</li>
              </ul>
              <p v-if="product.description" class="detalle__texto">{{ product.description }}</p>
              <p class="detalle__fecha">Publicado {{ desde(product.created_at) }}</p>

              <div v-if="esAmplio" class="detalle__compra es-fija"><component :is="compra" /></div>

              <PreguntaVendedor v-if="!mine && product.user" :producto="product" @chat="router.push(`/chat/${product.user_id}`)" @escribir="router.push({ path: `/chat/${product.user_id}`, query: { product: String(product.id) } })" />

              <router-link v-if="product.store" ref="tarjetaTienda" class="detalle__tienda" :data-caja="`tienda-${product.store.slug}`" :to="`/tabs/marketplace/store/${product.store.slug}`" @click="recordarCaja(($event.currentTarget as HTMLElement), `tienda-${product.store.slug}`)">
                <img v-if="product.store.logo_url" :src="product.store.logo_url" alt="" width="56" height="56" /><PiezaMercado v-else id="puesto" />
                <span><strong>{{ product.store.name }}</strong><VerifiedBadge v-if="product.store.is_verified" :paypal="product.store.accepts_paypal" /><small v-else>Emprendimiento</small></span>
                <ion-icon :icon="arrowForward" aria-hidden="true" />
              </router-link>

              <!-- Entrega dentro del campus y, si quien vende lo marcó, el punto exacto en el mapa -->
              <DeliveryMapCard v-if="product.universidad" :key="product.id" :campus="product.universidad" :point="deliveryPoint" :delivery-point="product.delivery_point" />
            </div>
          </div>

          <TiraProductos v-if="mas.from_seller.length" :titulo="mine ? 'También vendés' : `Más de ${product.store?.name ?? nombreCorto(product.user?.name)}`" :productos="mas.from_seller" />
          <TiraProductos v-if="mas.similar.length" titulo="Se le parecen" :productos="mas.similar" />
        </template>
      </main>
      <div v-if="product && !error && !esAmplio" slot="fixed" class="detalle__barra"><component :is="compra" /></div>
    </ion-content>

    <ion-modal :is-open="checkoutOpen" :initial-breakpoint="1" :breakpoints="[0, 1]" @didDismiss="checkoutOpen = false">
      <PayPalCheckoutSheet v-if="checkoutOpen && product" :product-id="product.id" @close="checkoutOpen = false" @paid="load" @orders="goToOrders" />
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, h, reactive, ref, watch, type VNode } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonModal, IonPage, useIonRouter } from '@ionic/vue'
import { arrowBack, arrowForward, cart as carritoLleno, cartOutline, createOutline, logoPaypal, shareSocialOutline } from 'ionicons/icons'
import AppHeader from '@/components/AppHeader.vue'
import BotonFavorito from '@/components/marketplace/BotonFavorito.vue'
import DeliveryMapCard from '@/components/marketplace/DeliveryMapCard.vue'
import GaleriaProducto from '@/components/marketplace/GaleriaProducto.vue'
import PayPalCheckoutSheet from '@/components/marketplace/PayPalCheckoutSheet.vue'
import PiezaMercado from '@/components/marketplace/PiezaMercado.vue'
import PrecioPapel from '@/components/marketplace/PrecioPapel.vue'
import PreguntaVendedor from '@/components/marketplace/PreguntaVendedor.vue'
import TiraProductos from '@/components/marketplace/TiraProductos.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import VerifiedBadge from '@/components/marketplace/VerifiedBadge.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { AuthService } from '@/services/auth'
import { alCarrito, compartirProducto } from '@/utils/mercado/acciones'
import { cargarFavoritos } from '@/utils/mercado/favoritos'
import { puestoDe } from '@/utils/mercado/piezas'
import { ESTADOS, desde, nombreCorto, precio } from '@/utils/mercado/textos'
import { anotarVisto, quitarVisto } from '@/utils/mercado/vistos'
import { recordarCaja } from '@/utils/movimiento'
import { openProductForm } from '@/utils/productForm'
import { cart } from '@/utils/useCart'
import { useTamano } from '@/utils/useTamano'
import type { Product } from '@/types/marketplace'
import '@/theme/marketplace.css'

const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()
const { esAmplio } = useTamano()

const product = ref<Product | null>(null)
const mas = reactive<{ from_seller: Product[]; similar: Product[] }>({ from_seller: [], similar: [] })
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const perdido = ref(false)
const guardaron = ref(0)
const checkoutOpen = ref(false)

const puesto = computed(() => puestoDe(product.value?.category))
// Punto exacto de entrega, si lo marcaron (si no, la tarjeta usa el centro del campus).
const deliveryPoint = computed(() => {
  const p = product.value
  return p?.delivery_lat != null && p?.delivery_lng != null ? { lat: Number(p.delivery_lat), lng: Number(p.delivery_lng) } : null
})
const mine = computed(() => product.value?.user_id === AuthService.getUser()?.id)
const inCart = computed(() => !!product.value && cart.has(product.value.id))
// Comercio verificado por LaU con PayPal habilitado: se puede pagar en línea.
const payable = computed(() => !!product.value?.store?.accepts_paypal)

function goToOrders() {
  checkoutOpen.value = false
  router.push('/tabs/marketplace/orders')
}
const volver = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/marketplace', 'back', 'replace'))

let turno = 0
async function load() {
  const id = Number(route.params.id)
  if (!id) return
  const mio = ++turno
  if (product.value?.id !== id) { product.value = null; Object.assign(mas, { from_seller: [], similar: [] }) }
  loading.value = true
  error.value = ''
  perdido.value = false
  try {
    const p = await marketplaceService.product(id)
    if (mio !== turno) return
    product.value = p
    guardaron.value = p.favorites_count ?? 0
    if (!mine.value) anotarVisto(p)
    // Lo que acompaña llega después: si falla, el producto se ve igual
    marketplaceService.related(id).then((r) => { if (mio === turno) Object.assign(mas, { from_seller: Array.isArray(r?.from_seller) ? r.from_seller : [], similar: Array.isArray(r?.similar) ? r.similar : [] }) }).catch(() => {})
  } catch (e) {
    if (mio !== turno) return
    perdido.value = (e as { response?: { status?: number } })?.response?.status === 404
    if (perdido.value) quitarVisto(id)
    error.value = marketplaceError(e, 'No pudimos abrir este producto.')
  } finally {
    if (mio === turno) loading.value = false
  }
}

async function add() {
  if (!product.value || busy.value) return
  if (inCart.value) return void router.push('/tabs/marketplace/cart')
  busy.value = true
  await alCarrito(product.value, Array.from(document.querySelectorAll<HTMLElement>('.galeria')).find((el) => el.offsetParent))
  busy.value = false
}

async function edit() {
  const { data } = await openProductForm(product.value)
  if (data?.updated) await load()
}

/** Los mismos botones: fijos abajo en el teléfono, junto a la descripción en escritorio */
const compra = (): VNode | null => {
  const p = product.value
  if (!p) return null
  if (mine.value) return h('div', { class: 'compra' }, [h('p', { class: 'compra__nota' }, 'Esto es tuyo.'), h('button', { type: 'button', class: 'lau-boton lau-boton--primario', onClick: () => router.push('/tabs/marketplace/dashboard') }, 'Ir a mi puesto')])
  if (!p.is_available) return h('div', { class: 'compra' }, [h('p', { class: 'compra__nota' }, 'Se acabó. Guardalo por si vuelve.')])
  return h('div', { class: 'compra' }, [
    h('strong', { class: 'compra__precio' }, precio(p.price)),
    payable.value ? h('button', { type: 'button', class: 'lau-boton compra__paypal', onClick: () => { checkoutOpen.value = true } }, [h(IonIcon, { icon: logoPaypal, 'aria-hidden': 'true' }), 'Comprar']) : null,
    h('button', { type: 'button', class: ['lau-boton', 'lau-boton--primario', { 'ya-esta': inCart.value }], disabled: busy.value, onClick: add }, [h(IonIcon, { icon: inCart.value ? carritoLleno : cartOutline, 'aria-hidden': 'true' }), inCart.value ? (payable.value ? 'Ver' : 'Ver en el carrito') : payable.value ? 'Al carrito' : 'Agregar al carrito']),
  ])
}

watch(() => route.params.id, () => { if (route.name === 'MarketplaceProduct') void load() }, { immediate: true })
void cargarFavoritos()
</script>

<style scoped>
.detalle__foto { position: relative; margin-inline: calc(var(--orilla) * -1); }
.detalle__botones { position: absolute; inset: 10px 10px auto; display: flex; gap: 6px; } .detalle__botones > span { flex: 1; }
.detalle__botones > button:not(.corazon) { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.94); color: #172033; font-size: 1.375rem; box-shadow: 0 2px 8px rgba(11, 6, 28, 0.2); cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.detalle__botones > button:active { transform: scale(0.88); }
.detalle__botones :deep(.corazon svg) { width: 44px; height: 44px; padding: 10px; }
.detalle__precio { position: absolute; left: 10px; bottom: -22px; z-index: 2; animation: etiqueta-cae 900ms var(--lau-asiento) 260ms backwards; }
@keyframes etiqueta-cae { from { transform: rotate(-64deg) scale(0.7); opacity: 0; } 45% { transform: rotate(9deg); opacity: 1; } 72% { transform: rotate(-9deg); } }
.detalle__datos { min-width: 0; padding-top: 40px; }
.detalle h1 { font-size: 1.75rem; font-weight: 750; line-height: 1.12; overflow-wrap: anywhere; }
.detalle__fichas { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.detalle__fichas li { display: inline-flex; align-items: center; gap: 7px; min-height: 36px; padding: 4px 13px; border-radius: 999px; background: var(--lau-superficie); font-weight: 600; font-size: 0.9375rem; }
.detalle__fichas .pieza-mercado { width: 26px; margin-left: -6px; } .detalle__fichas .es-poco { background: var(--lau-encuesta-suave); color: var(--lau-encuesta-texto); }
.detalle__texto { margin: 16px 0 0; font-size: 1.0625rem; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.detalle__fecha { margin: 10px 0 0; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.detalle__tienda { display: flex; align-items: center; gap: 14px; margin: 14px 0; padding: 12px 16px 12px 12px; border-radius: 24px; background: var(--lau-superficie); color: inherit; text-decoration: none; }
.detalle__tienda > img, .detalle__tienda > .pieza-mercado { flex: none; width: 56px; height: 56px; border-radius: 16px; object-fit: cover; }
.detalle__tienda > span { display: grid; gap: 3px; flex: 1; min-width: 0; } .detalle__tienda strong { font-family: var(--lau-titular); font-size: 1.125rem; line-height: 1.2; } .detalle__tienda small { color: var(--lau-tinta-2); font-size: 0.875rem; }
.detalle__tienda ion-icon { flex: none; font-size: 1.375rem; transition: transform 320ms var(--lau-asiento); }
.detalle > .tira { margin-top: 22px; }
.detalle__error { padding-top: 6px; }
.detalle__hueco { aspect-ratio: 1 / 0.94; margin-inline: calc(var(--orilla) * -1); border-radius: 0; } .detalle__hueco.es-texto { aspect-ratio: auto; height: 160px; margin: 40px 0 0; border-radius: 24px; }
/* Barra de compra: siempre a mano, por encima de la navegación */
.detalle__barra { left: var(--orilla); right: var(--orilla); bottom: calc(var(--lau-nav-space, 0px) + 10px); z-index: 5; padding: 6px; border-radius: 999px; background: var(--lau-superficie); box-shadow: 0 10px 30px -6px rgba(11, 6, 28, 0.42); animation: barra-sube 520ms var(--lau-asiento) 160ms backwards; }
@keyframes barra-sube { from { transform: translateY(140%); } }
.detalle__compra { margin-top: 20px; } .detalle__compra :deep(.compra__precio) { padding-left: 0; font-size: 1.75rem; }
:deep(.compra) { display: flex; align-items: center; gap: 8px; } :deep(.compra__precio) { flex: none; padding: 0 8px 0 16px; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.375rem; } :deep(.compra .lau-boton) { flex: 1; min-height: 52px; font-size: 1.0625rem; white-space: nowrap; }
:deep(.compra .lau-boton.ya-esta) { background: #0b7a48; } :deep(.compra__paypal) { background: #ffd23f; color: #172033; } :deep(.compra__nota) { flex: 1; margin: 0; padding: 12px 8px 12px 18px; font-weight: 600; }
.detalle-page ion-content { --padding-bottom: calc(var(--lau-nav-space, 0px) + 96px) !important; }
@media (hover: hover) { .detalle__tienda:hover ion-icon { transform: translateX(6px); } }
@media (min-width: 768px) and (max-width: 1099px) { .detalle__foto :deep(.galeria__pista) { aspect-ratio: 16 / 10; } .detalle__foto { margin-top: -20px; } .detalle h1 { font-size: 2.25rem; } }
@media (min-width: 1100px) {
  .detalle__dos { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 40px; align-items: start; margin-bottom: 20px; }
  .detalle__foto { position: sticky; top: 20px; margin: 0; } .detalle__datos { padding-top: 4px; } .detalle h1 { font-size: 2.5rem; }
  .detalle__hueco { margin: 0; border-radius: 30px; } .detalle__hueco.es-texto { height: 300px; margin: 0; }
  .detalle-page ion-content { --padding-bottom: 48px !important; }
}
@media (prefers-reduced-motion: reduce) { .detalle__precio, .detalle__barra { animation: none; } }
</style>
