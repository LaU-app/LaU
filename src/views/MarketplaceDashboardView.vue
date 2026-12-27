<template>
  <ion-page class="market-ui">
    <AppHeader />
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh"><ion-refresher-content pulling-text="Soltá para actualizar" refreshing-spinner="crescent" /></ion-refresher>
      <main class="mercado panel">
        <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="load">Reintentar</button></p>
        <div v-if="loading && !data" role="status"><span class="solo-lector">Cargando tu puesto</span><span class="lau-esqueleto panel__hueco" /></div>

        <template v-if="data">
          <!-- Sin tienda se vende a nombre propio; la tienda con nombre y logo es opcional -->
          <FachadaTienda :store="data.store" :persona="me">
            <p class="panel__texto">{{ data.store ? data.store.description : 'Vendés a tu nombre. Si querés letrero propio, abrí una tienda.' }}</p>
            <div class="panel__acciones">
              <button type="button" class="lau-boton lau-boton--primario" @click="publish"><ion-icon :icon="add" aria-hidden="true" />Publicar</button>
              <button type="button" class="lau-boton lau-boton--borde" @click="openWizard(data.store)"><ion-icon :icon="data.store ? createOutline : storefrontOutline" aria-hidden="true" />{{ data.store ? 'Editar' : 'Abrir tienda' }}</button>
              <button v-if="data.store" type="button" class="lau-boton lau-boton--borde" @click="router.push(`/tabs/marketplace/store/${data.store.slug}`)"><ion-icon :icon="eyeOutline" aria-hidden="true" />Ver</button>
            </div>
          </FachadaTienda>

          <div class="panel__dos">
            <div class="panel__columna">
              <div class="numeros">
                <section class="numeros__mes"><h2>Entregado este mes</h2><strong><NumeroVivo :valor="dinero(data.metrics.delivered_this_month)" /></strong>
                  <p>{{ cambio }}</p></section>
                <router-link to="/tabs/marketplace/orders?ver=ventas" class="numeros__uno es-espera"><strong><NumeroVivo :valor="data.metrics.pending_orders" /></strong>por entregar</router-link>
                <div class="numeros__uno"><strong><NumeroVivo :valor="data.metrics.favorites ?? 0" /></strong>guardados</div>
                <div class="numeros__uno"><strong><NumeroVivo :valor="data.metrics.delivered_total" /></strong>{{ data.metrics.delivered_total === 1 ? 'entrega' : 'entregas' }}</div>
              </div>
              <SemanasVenta v-if="data.weekly?.length" :semanas="data.weekly" />
              <MisPublicaciones ref="mias" @publicar="publish" @cambio="load" />
            </div>

            <div class="panel__columna">
              <section v-if="data.recent_orders.length" class="panel__caja">
                <header><h2>Últimos apartados</h2><router-link class="lau-boton lau-boton--texto" to="/tabs/marketplace/orders?ver=ventas">Ver todos</router-link></header>
                <ul>
                  <li v-for="order in data.recent_orders" :key="order.id"><Retrato :user="order.buyer" :lado="44" redondo /><div><strong>{{ order.buyer?.name ?? 'Estudiante' }}</strong><span>{{ cuantos(order.items.length, 'cosa', 'cosas') }}, {{ desde(order.created_at) }}</span></div><div class="panel__derecha"><strong>{{ dinero(order.total) }}</strong><span :class="`es-${order.status}`">{{ ESTADO[order.status] }}</span></div></li>
                </ul>
              </section>
              <section v-if="data.top_products?.length" class="panel__caja">
                <header><h2>Lo que más sale</h2></header>
                <ol><li v-for="(p, i) in data.top_products" :key="p.name"><b>{{ i + 1 }}</b><div><strong>{{ p.name }}</strong><i :style="{ '--ancho': p.units / (data.top_products?.[0].units || 1) }" /></div><span>{{ p.units }}</span></li></ol>
              </section>
              <router-link to="/tabs/marketplace/empresa" class="panel__negocio"><span><strong>{{ negocio.titulo }}</strong>{{ negocio.texto }}</span><PiezaMercado :id="data.store?.is_verified ? 'estrella' : 'carne'" /></router-link>
            </div>
          </div>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, modalController } from '@ionic/vue'
import { add, createOutline, eyeOutline, storefrontOutline } from 'ionicons/icons'
import AppHeader from '@/components/AppHeader.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import Retrato from '@/components/lau/Retrato.vue'
import FachadaTienda from '@/components/marketplace/FachadaTienda.vue'
import MisPublicaciones from '@/components/marketplace/MisPublicaciones.vue'
import PiezaMercado from '@/components/marketplace/PiezaMercado.vue'
import SemanasVenta from '@/components/marketplace/SemanasVenta.vue'
import StoreWizardModal from '@/components/marketplace/StoreWizardModal.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { cuantos, desde, dinero } from '@/utils/mercado/textos'
import { PRODUCT_FORM_CLASS, openProductForm } from '@/utils/productForm'
import { useSesion } from '@/utils/useSesion'
import { useStudyScreen } from '@/utils/useStudyScreen'
import type { MarketplaceUser, Store, StoreDashboard } from '@/types/marketplace'
import '@/theme/marketplace.css'

const router = useRouter()
const sesion = useSesion()
const me = computed(() => sesion.user as unknown as MarketplaceUser | null)
const ESTADO: Record<string, string> = { pending: 'pendiente', delivered: 'entregado', cancelled: 'cancelado' }
const data = ref<StoreDashboard | null>(null)
const loading = ref(true)
const error = ref('')
const mias = ref<InstanceType<typeof MisPublicaciones> | null>(null)

const cambio = computed(() => {
  const m = data.value?.metrics
  if (!m) return ''
  if (m.change_percent === null) return m.delivered_this_month ? 'El mes pasado no hubo entregas.' : 'Todavía nada. La primera es la que cuesta.'
  if (!m.change_percent) return 'Igual que el mes pasado.'
  return `${Math.abs(m.change_percent)} % ${m.change_percent > 0 ? 'más' : 'menos'} que el mes pasado.`
})
const negocio = computed(() => {
  const s = data.value?.store
  if (s?.accepts_paypal) return { titulo: 'Negocio verificado', texto: 'Cobrás con PayPal' }
  if (s?.is_verified) return { titulo: 'Negocio verificado', texto: 'Podés pedir cobros en línea' }
  return { titulo: '¿Negocio inscrito?', texto: 'Verificalo y ganá el distintivo' }
})

async function load() {
  loading.value = true
  error.value = ''
  try { data.value = await marketplaceService.dashboard() } catch (e) { error.value = marketplaceError(e, 'No pudimos cargar tu puesto.') } finally { loading.value = false }
}
async function refresh(event: CustomEvent) {
  await Promise.all([load(), mias.value?.cargar()])
  await (event.target as HTMLIonRefresherElement).complete()
}
async function openWizard(store?: Store | null) {
  const modal = await modalController.create({ component: StoreWizardModal, componentProps: { store: store ?? null }, cssClass: PRODUCT_FORM_CLASS, htmlAttributes: { 'aria-label': store ? 'Editar tienda' : 'Abrir tienda' } })
  await modal.present()
  const { data: result } = await modal.onDidDismiss()
  if (result?.saved) await Promise.all([load(), mias.value?.cargar()])
}
async function publish() {
  const { data: result } = await openProductForm()
  if (result?.created) await Promise.all([load(), mias.value?.cargar()])
}
useStudyScreen(load, ['marketplace'])
</script>

<style scoped>
.panel__hueco { height: 230px; margin-inline: calc(var(--orilla) * -1); border-radius: 0; }
.panel__texto { max-width: 56ch; margin: 0; color: var(--lau-tinta-2); line-height: 1.4; } .panel__acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.panel__dos, .panel__columna { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-content: start; min-width: 0; } .panel__dos { margin-top: 24px; }
.numeros { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.numeros__mes { grid-column: 1 / -1; padding: 20px; border-radius: 28px; background: var(--lau-marca); color: #fff; } .numeros__mes h2 { font-family: var(--lau-texto); font-size: 1rem; font-weight: 600; letter-spacing: 0; } .numeros__mes strong { display: block; margin: 4px 0 6px; font-family: var(--lau-marquesina); font-weight: 400; font-size: 3.25rem; line-height: 1; } .numeros__mes p { margin: 0; }
.numeros__uno { display: grid; align-content: space-between; min-height: 96px; padding: 14px; border-radius: 24px; background: var(--lau-superficie); color: var(--lau-tinta-2); font-size: 0.9375rem; line-height: 1.2; text-decoration: none; } .numeros__uno strong { color: var(--lau-tinta); font-family: var(--lau-marquesina); font-weight: 400; font-size: 2.125rem; line-height: 1; }
.numeros__uno.es-espera { background: #ffd23f; color: #172033; } .es-espera strong { color: inherit; }
.panel__caja { padding: 20px; border-radius: 28px; background: var(--lau-superficie); } .panel__caja header { display: flex; align-items: center; justify-content: space-between; min-height: 32px; } .panel__caja h2 { font-size: 1.25rem; } .panel__caja header .lau-boton { margin: -8px -12px -8px 0; text-decoration: none; }
.panel__caja :is(ul, ol) { margin: 8px 0 0; padding: 0; list-style: none; } .panel__caja li { display: flex; align-items: center; gap: 12px; padding: 9px 0; } .panel__caja li > div:not(.panel__derecha) { flex: 1; min-width: 0; } .panel__caja li strong { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 650; } .panel__caja li div > span { color: var(--lau-tinta-2); font-size: 0.9375rem; }
.panel__derecha { text-align: right; } .panel__derecha .es-pending { color: var(--lau-encuesta-texto); } .panel__derecha .es-delivered { color: var(--lau-util); }
.panel__caja ol b { flex: none; width: 24px; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; } .panel__caja ol i { display: block; height: 6px; margin-top: 5px; border-radius: 3px; background: var(--lau-accion); transform: scaleX(var(--ancho)); transform-origin: 0 50%; }
.panel__negocio { position: relative; display: flex; align-items: center; min-height: 92px; margin-top: 10px; padding: 16px 116px 16px 20px; border-radius: 28px; background: #0b7a48; color: #fff; text-decoration: none; } .panel__negocio span { display: grid; gap: 4px; line-height: 1.3; } .panel__negocio strong { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.375rem; line-height: 1.08; } .panel__negocio .pieza-mercado { position: absolute; right: 12px; top: -14px; width: 98px; rotate: 8deg; }
@media (min-width: 1100px) { .panel__dos { grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr); gap: 20px; } .numeros { grid-template-columns: 2fr repeat(3, minmax(0, 1fr)); } .numeros__mes { grid-column: auto; } .numeros__mes strong { font-size: 2.5rem; } }
@media (min-width: 768px) and (max-width: 1099px) { .mercado.panel { max-width: 760px; } }
</style>
