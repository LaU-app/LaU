<template>
  <ion-page class="market-ui">
    <AppHeader />
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refrescar"><ion-refresher-content pulling-text="Soltá para actualizar" refreshing-spinner="crescent" /></ion-refresher>
      <main class="mercado pedidos">
        <CabezaMercado titulo="Apartados" pieza="recibo" />

        <div v-marca:blanca class="lado" role="group" aria-label="Compras o ventas">
          <button type="button" :aria-pressed="tab === 'purchases'" @click="tab = 'purchases'">Lo que compré</button>
          <button type="button" :aria-pressed="tab === 'sales'" @click="tab = 'sales'">Lo que vendí</button>
        </div>
        <div class="estados" role="group" aria-label="Estado">
          <button v-for="s in ESTADOS_PEDIDO" :key="s.texto" type="button" class="lau-chip" :aria-pressed="status === s.valor" @click="status = s.valor">{{ s.texto }}</button>
        </div>

        <!-- Lo primero que hace falta saber: con quién, dónde y a qué hora -->
        <section v-if="proximo" ref="cartel" class="proximo" aria-labelledby="proximo-titulo">
          <span class="proximo__quien" aria-hidden="true"><RetratoFicha :persona="tab === 'purchases' ? proximo.seller : proximo.buyer" amplio /></span>
          <h2 id="proximo-titulo">{{ cuando(proximo.meeting_at) }}</h2>
          <p>{{ proximo.meeting_point ? `${proximo.meeting_point}, con` : 'Con' }} {{ nombreCorto((tab === 'purchases' ? proximo.seller : proximo.buyer)?.name) }}</p>
        </section>

        <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="load()">Reintentar</button></p>
        <div v-if="loading && !orders.length" class="pedidos__lista" role="status"><span class="solo-lector">Cargando apartados</span><span v-for="n in 2" :key="n" class="lau-esqueleto pedidos__hueco" /></div>
        <VacioMercado v-else-if="!orders.length && !error" :key="tab + status" v-bind="vacio" @accion="tab === 'sales' ? publicar() : router.push('/tabs/marketplace')" />
        <TransitionGroup v-else name="pedido" tag="div" class="pedidos__lista">
          <TarjetaPedido v-for="order in orders" :key="order.id" :order="order" :es-compra="tab === 'purchases'" :ocupado="busy === order.id" @entregar="deliver" @cancelar="cancel" @chat="openChat" @encuentro="acordar = $event" />
        </TransitionGroup>
        <button v-if="page < lastPage" type="button" class="lau-boton lau-boton--ancho pedidos__mas" :disabled="loading" @click="load(true)">{{ loading ? 'Trayendo…' : 'Ver más' }}</button>
      </main>
    </ion-content>

    <ion-modal class="mercado-hoja" :is-open="Boolean(acordar)" aria-label="Acordar encuentro" @willPresent="llenar" @didDismiss="acordar = null">
      <form v-if="acordar" class="mercado-hoja__caja" @submit.prevent="guardarEncuentro">
        <header><h2>Acordar encuentro</h2><button type="button" class="lau-icono" aria-label="Cerrar" @click="acordar = null"><ion-icon :icon="close" aria-hidden="true" /></button></header>
        <CuandoYDonde v-model:lugar="lugar" v-model:hora="hora" class="mercado-hoja__cuerpo" :sugeridos="[acordar.meeting_point]" :ocupado="busy === acordar.id" />
        <footer><button type="submit" class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="busy === acordar.id || !lugar.trim() || (Boolean(hora) && new Date(hora).getTime() <= Date.now())">Guardar</button></footer>
      </form>
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonModal, IonPage, IonRefresher, IonRefresherContent, alertController } from '@ionic/vue'
import { close } from 'ionicons/icons'
import AppHeader from '@/components/AppHeader.vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import CabezaMercado from '@/components/marketplace/CabezaMercado.vue'
import CuandoYDonde from '@/components/marketplace/CuandoYDonde.vue'
import TarjetaPedido from '@/components/marketplace/TarjetaPedido.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { cuando, nombreCorto, paraCampo } from '@/utils/mercado/textos'
import { openProductForm } from '@/utils/productForm'
import { avisar } from '@/utils/useAvisos'
import { useStudyScreen } from '@/utils/useStudyScreen'
import type { Order } from '@/types/marketplace'
import '@/theme/marketplace.css'

const router = useRouter()
const ESTADOS_PEDIDO = [
  { texto: 'Todos', valor: undefined as string | undefined },
  { texto: 'Pendientes', valor: 'pending' },
  { texto: 'Entregados', valor: 'delivered' },
  { texto: 'Cancelados', valor: 'cancelled' },
]

// Desde el puesto se entra directo a lo vendido: ?ver=ventas
const route = useRoute()
const tab = ref<'purchases' | 'sales'>(route.query.ver === 'ventas' ? 'sales' : 'purchases')
watch(() => route.query.ver, (v) => { if (v === 'ventas') tab.value = 'sales' })
const status = ref<string | undefined>(undefined)
const orders = ref<Order[]>([])
const loading = ref(true)
const error = ref('')
const busy = ref<number | null>(null)
const page = ref(1)
const lastPage = ref(1)

const proximo = computed(() => orders.value.filter(o => o.status === 'pending' && o.meeting_at && new Date(o.meeting_at).getTime() > Date.now() - 1800000)
  .sort((a, b) => new Date(a.meeting_at!).getTime() - new Date(b.meeting_at!).getTime())[0] ?? null)
const vacio = computed(() => {
  if (status.value === 'cancelled') return { pieza: 'estrella', titulo: 'Nadie se echó para atrás', texto: 'Acá aparece lo que se cancele.' }
  if (tab.value === 'sales') return { pieza: 'puesto', titulo: 'Nadie te apartó nada, todavía', texto: 'Una foto con buena luz hace milagros.', accion: 'Publicar algo' }
  return { pieza: 'recibo', titulo: 'Ni un recibo', texto: 'Lo que apartes queda acá con su lugar, su hora y a quién buscar.', accion: 'Ir al mercadito' }
})

let request = 0
async function load(append = false) {
  const id = ++request
  loading.value = true
  error.value = ''
  try {
    const fetcher = tab.value === 'purchases' ? marketplaceService.purchases : marketplaceService.sales
    const result = await fetcher(append ? page.value + 1 : 1, status.value)
    if (id !== request) return
    const lista = Array.isArray(result?.data) ? result.data : []
    orders.value = append ? [...orders.value, ...lista] : lista
    page.value = result.current_page
    lastPage.value = result.last_page
  } catch (e) {
    if (id === request) error.value = marketplaceError(e, 'No pudimos cargar tus apartados.')
  } finally {
    if (id === request) loading.value = false
  }
}
async function refrescar(e: CustomEvent) { await load(); await (e.target as HTMLIonRefresherElement).complete() }

function replace(updated: Order) {
  const index = orders.value.findIndex(order => order.id === updated.id)
  // Algunas respuestas llegan sin la tienda: se conserva la que ya estaba
  if (index >= 0) orders.value[index] = { ...updated, store: updated.store ?? orders.value[index].store }
}

async function deliver(order: Order) {
  const alert = await alertController.create({
    header: '¿Ya lo entregaste?',
    message: `${order.code} queda como entregado y no se puede deshacer.`,
    buttons: [
      { text: 'Todavía no', role: 'cancel' },
      { text: 'Sí, entregado', handler: () => { void run(order, () => marketplaceService.deliverOrder(order.id), 'Entregado.') } },
    ],
  })
  await alert.present()
}

async function cancel(order: Order) {
  const alert = await alertController.create({
    header: '¿Cancelar el apartado?',
    message: 'Las unidades vuelven a estar a la venta.',
    inputs: [{ name: 'reason', type: 'text', placeholder: 'Motivo (opcional)', attributes: { maxlength: 255 } }],
    buttons: [
      { text: 'Conservar', role: 'cancel' },
      { text: 'Cancelar apartado', role: 'destructive', handler: data => { void run(order, () => marketplaceService.cancelOrder(order.id, data?.reason), 'Apartado cancelado.') } },
    ],
  })
  await alert.present()
}

async function run(order: Order, action: () => Promise<Order>, message: string): Promise<boolean> {
  busy.value = order.id
  try {
    replace(await action())
    avisar(message)
    return true
  } catch (e) {
    avisar(marketplaceError(e), { error: true })
    await load()
    return false
  } finally {
    busy.value = null
  }
}

/* Punto y hora: los puede proponer cualquiera de las dos partes mientras esté pendiente */
const acordar = ref<Order | null>(null)
const lugar = ref('')
const hora = ref('')
function llenar() { lugar.value = acordar.value?.meeting_point ?? ''; hora.value = paraCampo(acordar.value?.meeting_at) }
async function guardarEncuentro() {
  const o = acordar.value
  if (!o) return
  const datos: { meeting_point: string | null; meeting_at?: string | null } = { meeting_point: lugar.value.trim() || null }
  // La API exige una hora futura: si no cambió, no se manda
  if (hora.value !== paraCampo(o.meeting_at)) datos.meeting_at = hora.value ? new Date(hora.value).toISOString() : null
  if (await run(o, () => marketplaceService.updateMeeting(o.id, datos), 'Encuentro guardado. Avisale por el chat.')) acordar.value = null
}

async function publicar() { await openProductForm() }
const openChat = (order: Order) => router.push(`/chat/${tab.value === 'purchases' ? order.seller_id : order.buyer_id}`)

watch(tab, () => { orders.value = [] })
watch([tab, status], () => { void load() })
useStudyScreen(load, ['marketplace'])
</script>

<style scoped>
.mercado.pedidos { max-width: 768px; }
.lado { position: relative; display: flex; padding: 5px; border-radius: 999px; background: var(--lau-superficie-2); } .lado button { flex: 1; min-height: 46px; padding: 0 10px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 650; font-size: 1.0625rem; cursor: pointer; } .lado button[aria-pressed='true'] { color: var(--lau-tinta); }
.estados { display: flex; gap: 8px; margin: 12px calc(var(--orilla) * -1) 18px; padding-inline: var(--orilla); overflow-x: auto; scrollbar-width: none; } .estados::-webkit-scrollbar { display: none; } .estados .lau-chip { flex: none; }
.proximo { position: relative; z-index: 0; min-height: 116px; margin: 66px 0 18px; padding: 20px 156px 18px 20px; border-radius: 28px; background: var(--lau-marca); color: #fff; }
.proximo h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; line-height: 1.08; letter-spacing: 0; } .proximo h2::first-letter { text-transform: uppercase; } .proximo p { margin: 6px 0 0; line-height: 1.35; overflow-wrap: anywhere; }
.proximo__quien { position: absolute; right: 8px; bottom: 0; width: 142px; height: 157px; clip-path: inset(-80px -8px 0 -8px round 0 0 28px 0); } .proximo__quien > * { display: block; width: 100%; }
.pedidos__lista { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; } .pedidos__hueco { height: 280px; border-radius: 28px; } .pedidos__mas { margin-top: 14px; }
.pedido-enter-active { transition: transform 460ms var(--lau-asiento), opacity 200ms ease; } .pedido-enter-from { transform: translateY(40px) scale(0.96); opacity: 0; }
</style>
