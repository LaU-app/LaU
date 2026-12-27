<template>
  <ion-page class="market-ui">
    <AppHeader />
    <ion-content>
      <main class="mercado tienda">
        <button type="button" class="tienda__volver" aria-label="Volver" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
        <VacioMercado v-if="error" pieza="puesto" :titulo="perdida ? 'Este puesto cerró' : 'No abrió el puesto'" :texto="perdida ? 'Quien atendía lo pausó o lo quitó.' : error" :accion="perdida ? 'Ver el mercadito' : 'Reintentar'" @accion="perdida ? router.push('/tabs/marketplace') : load()" />
        <div v-else-if="loading && !store" role="status"><span class="solo-lector">Cargando tienda</span><span class="lau-esqueleto tienda__hueco" /></div>

        <template v-if="store && !error">
          <FachadaTienda :store="store" :persona="store.user">
            <p v-if="store.description" class="tienda__texto">{{ store.description }}</p>
            <ul class="tienda__datos">
              <li><strong><NumeroVivo :valor="total" /></strong>{{ total === 1 ? 'cosa en venta' : 'cosas en venta' }}</li>
              <li v-if="stats?.delivered"><strong><NumeroVivo :valor="stats.delivered" /></strong>{{ stats.delivered === 1 ? 'entrega' : 'entregas' }}</li>
              <li v-if="abierta">Abrió en {{ abierta }}</li>
            </ul>
            <div class="tienda__acciones">
              <button v-if="mia" type="button" class="lau-boton lau-boton--primario" @click="router.push('/tabs/marketplace/dashboard')"><ion-icon :icon="createOutline" aria-hidden="true" />Administrar</button>
              <button v-else-if="store.user" type="button" class="lau-boton lau-boton--primario" @click="router.push(`/chat/${store.user.id}`)"><ion-icon :icon="chatbubblesOutline" aria-hidden="true" />Escribirle</button>
              <button type="button" class="lau-boton lau-boton--borde" @click="compartir(store.name, `Mirá ${store.name} en el Marketplace de LaU`, enlace)"><ion-icon :icon="shareSocialOutline" aria-hidden="true" />Compartir</button>
              <a v-if="store.instagram" class="lau-icono tienda__red" :href="instagramUrl" target="_blank" rel="noopener" :aria-label="`Instagram de ${store.name}`"><ion-icon :icon="logoInstagram" aria-hidden="true" /></a>
              <a v-if="store.whatsapp" class="lau-icono tienda__red" :href="whatsappUrl" target="_blank" rel="noopener" :aria-label="`WhatsApp de ${store.name}`"><ion-icon :icon="logoWhatsapp" aria-hidden="true" /></a>
            </div>
          </FachadaTienda>

          <h2 v-if="products.length" class="tienda__rotulo">En el mostrador</h2>
          <VacioMercado v-if="!products.length" pieza="caja" titulo="Mostrador limpio" :texto="mia ? 'Publicá algo y aparece acá.' : 'Todavía no hay nada a la venta en este puesto.'" />
          <div v-else class="product-grid tienda__grilla">
            <ProductCard v-for="(product, i) in products" :key="product.id" v-asoma :product="product" :forma="esMovil && i === 0 && products.length % 2 ? 'ancha' : 'normal'" @open="router.push(`/tabs/marketplace/product/${product.id}`)" @add="(p, desde) => alCarrito(p, desde)" />
          </div>
          <button v-if="pagina < ultima" type="button" class="lau-boton lau-boton--ancho" :disabled="loading" @click="load(true)">{{ loading ? 'Trayendo…' : 'Ver más' }}</button>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, useIonRouter } from '@ionic/vue'
import { arrowBack, chatbubblesOutline, createOutline, logoInstagram, logoWhatsapp, shareSocialOutline } from 'ionicons/icons'
import AppHeader from '@/components/AppHeader.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import FachadaTienda from '@/components/marketplace/FachadaTienda.vue'
import ProductCard from '@/components/marketplace/ProductCard.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import { AuthService } from '@/services/auth'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { alCarrito, compartir } from '@/utils/mercado/acciones'
import { cargarFavoritos } from '@/utils/mercado/favoritos'
import { productUrl } from '@/utils/productLink'
import { useTamano } from '@/utils/useTamano'
import type { Product, Store, StoreStats } from '@/types/marketplace'
import '@/theme/marketplace.css'

const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()
const { esMovil } = useTamano()
const store = ref<Store | null>(null)
const products = ref<Product[]>([])
const stats = ref<StoreStats | null>(null)
const total = ref(0)
const pagina = ref(1)
const ultima = ref(1)
const loading = ref(true)
const error = ref('')
const perdida = ref(false)

const mia = computed(() => store.value?.user?.id === AuthService.getUser()?.id)
const abierta = computed(() => {
  if (!stats.value?.since) return null
  const d = new Date(stats.value.since)
  return d.toLocaleDateString('es-SV', { month: 'long', year: 'numeric' })
})
const instagramUrl = computed(() => {
  const handle = (store.value?.instagram ?? '').replace('@', '').trim()
  return handle.startsWith('http') ? handle : `https://instagram.com/${handle}`
})
const whatsappUrl = computed(() => `https://wa.me/${(store.value?.whatsapp ?? '').replace(/[^0-9]/g, '')}`)
/** El mismo dominio público que usan los enlaces de producto */
const enlace = computed(() => productUrl(0).replace(/product\/0$/, `store/${store.value?.slug}`))
const volver = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/marketplace', 'back', 'replace'))

let turno = 0
async function load(mas = false) {
  const slug = String(route.params.slug ?? '')
  if (!slug) return
  const mio = ++turno
  if (store.value && store.value.slug !== slug) { store.value = null; products.value = [] }
  loading.value = true
  error.value = ''
  perdida.value = false
  try {
    const r = await marketplaceService.store(slug, mas ? pagina.value + 1 : 1)
    if (mio !== turno) return
    store.value = r.store
    stats.value = r.stats ?? null
    products.value = mas ? [...products.value, ...r.products.data] : r.products.data
    total.value = r.products.total
    pagina.value = r.products.current_page
    ultima.value = r.products.last_page
  } catch (e) {
    if (mio !== turno) return
    perdida.value = (e as { response?: { status?: number } })?.response?.status === 404
    error.value = marketplaceError(e, 'No pudimos abrir esta tienda.')
  } finally { if (mio === turno) loading.value = false }
}
watch(() => route.params.slug, () => { if (route.name === 'MarketplaceStore') void load() }, { immediate: true })
void cargarFavoritos()
</script>

<style scoped>
.tienda { position: relative; }
.tienda__volver { position: absolute; left: 12px; top: 10px; z-index: 3; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.95); color: #172033; font-size: 1.375rem; box-shadow: 0 2px 8px rgba(11, 6, 28, 0.24); cursor: pointer; }
.tienda__hueco { height: 230px; margin-inline: calc(var(--orilla) * -1); border-radius: 0; }
.tienda__texto { max-width: 60ch; margin: 0; font-size: 1.0625rem; line-height: 1.45; }
.tienda__datos { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 22px; margin: 6px 0 0; padding: 0; list-style: none; color: var(--lau-tinta-2); }
.tienda__datos li { display: flex; align-items: baseline; gap: 6px; } .tienda__datos strong { color: var(--lau-tinta); font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; }
.tienda__acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; } .tienda__red { background: var(--lau-superficie); color: var(--lau-tinta); }
.tienda__rotulo { margin: 28px 0 14px; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; letter-spacing: 0; }
@media (min-width: 768px) { .tienda__volver { left: 40px; top: 30px; } .tienda__grilla { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 1300px) { .tienda__grilla { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
