<template>
  <ion-page class="market-ui">
    <AppHeader />
    <ion-content>
      <main class="mercado canasta">
        <CabezaMercado :titulo="cart.isEmpty.value ? 'Tu canasta' : `${cuantos(cart.count.value, 'cosa', 'cosas')} en tu canasta`" :texto="cart.isEmpty.value ? '' : 'Todavía no están apartadas: revisá y confirmá.'" :pieza="cart.isEmpty.value ? '' : 'canasta'" volver />

        <template v-if="cart.isEmpty.value">
          <VacioMercado pieza="canasta" titulo="Canasta vacía, billetera tranquila" texto="Lo que agregués espera acá, agrupado por quien lo vende." accion="Ir al mercadito" @accion="router.push('/tabs/marketplace')" />
          <TiraProductos titulo="Volvé a mirarlos" :productos="vistos" />
        </template>

        <div v-else class="canasta__dos">
          <div class="canasta__cosas">
            <p v-if="cart.busy.value" class="solo-lector" role="status">Revisando precios y existencias</p>
            <TransitionGroup name="aviso">
              <p v-for="issue in cart.issues" :key="issue.product_id + issue.type" class="canasta__aviso" role="status"><ion-icon :icon="alertCircle" aria-hidden="true" /><span>{{ issue.message }}</span><button v-if="issue.type === 'gone'" type="button" class="lau-boton lau-boton--texto" @click="cart.remove(issue.product_id)">Quitar</button></p>
            </TransitionGroup>

            <!-- Una bolsa por persona: las tiendas con PayPal se pagan en línea; el resto se aparta -->
            <section v-for="group in cart.bySeller.value" :key="group.seller_id" class="bolsa" :aria-label="`De ${group.seller_name}`">
              <header>
                <img v-if="group.store_logo_url" :src="group.store_logo_url" alt="" width="36" height="36" /><PiezaMercado v-else id="bolsa" />
                <h2>{{ group.seller_name }}</h2>
                <span class="bolsa__pago" :class="{ 'es-paypal': group.accepts_paypal }"><ion-icon v-if="group.accepts_paypal" :icon="logoPaypal" aria-hidden="true" />{{ group.accepts_paypal ? 'PayPal' : 'Pagás al recibir' }}</span>
              </header>
              <TransitionGroup name="cosa" tag="ul">
                <li v-for="item in group.items" :key="item.product_id" class="cosa">
                  <router-link :to="`/tabs/marketplace/product/${item.product_id}`" class="cosa__foto" tabindex="-1" aria-hidden="true"><PiezaMercado id="caja" /><img v-if="item.image_url" :src="item.image_url" alt="" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" /></router-link>
                  <div>
                    <router-link :to="`/tabs/marketplace/product/${item.product_id}`" class="cosa__nombre">{{ item.name }}</router-link>
                    <div class="cosa__pie">
                      <strong><NumeroVivo :valor="dinero(item.price * item.quantity)" /></strong>
                      <span class="paso" role="group" :aria-label="`Cantidad de ${item.name}`">
                        <button type="button" :aria-label="item.quantity > 1 ? `Quitar una unidad de ${item.name}` : `Sacar ${item.name} de la canasta`" @click="cart.decrement(item.product_id)"><ion-icon :icon="item.quantity > 1 ? remove : trashOutline" aria-hidden="true" /></button>
                        <output><NumeroVivo :valor="item.quantity" /></output>
                        <button type="button" :disabled="item.quantity >= item.stock" :aria-label="`Agregar una unidad de ${item.name}`" @click="cart.increment(item.product_id)"><ion-icon :icon="add" aria-hidden="true" /></button>
                      </span>
                    </div>
                    <small v-if="item.quantity >= item.stock" class="cosa__tope">{{ item.stock === 1 ? 'Es la única que hay' : `Son las ${item.stock} que hay` }}</small>
                  </div>
                </li>
              </TransitionGroup>
              <button v-if="group.accepts_paypal" type="button" class="lau-boton bolsa__pagar" :disabled="cart.busy.value || confirming" @click="payGroup(group)"><ion-icon :icon="logoPaypal" aria-hidden="true" />Pagar {{ dinero(group.subtotal) }} con PayPal</button>
            </section>
            <button type="button" class="lau-boton lau-boton--texto canasta__vaciar" @click="confirmClear">Vaciar la canasta</button>
          </div>

          <div class="canasta__cierre">
            <section v-if="reserveGroups.length" class="canasta__plan">
              <CuandoYDonde v-model:lugar="meetingPoint" v-model:hora="meetingAt" :sugeridos="puntos" :ocupado="confirming" />
              <label class="canasta__nota"><span>Un mensaje, si querés</span><textarea v-model="note" class="lau-entrada" rows="2" maxlength="500" placeholder="Ando con mochila verde" :disabled="confirming" /></label>
            </section>

            <ReciboMercado class="canasta__recibo">
              <dl>
                <div v-for="g in cart.bySeller.value" :key="g.seller_id"><dt>{{ g.seller_name }}</dt><dd>{{ dinero(g.subtotal) }}</dd></div>
                <div v-if="paypalGroups.length && reserveGroups.length" class="es-corte"><dt>Con PayPal, arriba</dt><dd>{{ dinero(paypalTotal) }}</dd></div>
                <div class="es-total"><dt>{{ reserveGroups.length ? 'Pagás al recibir' : 'Con PayPal' }}</dt><dd><NumeroVivo :valor="dinero(reserveGroups.length ? reserveTotal : paypalTotal)" /></dd></div>
              </dl>
            </ReciboMercado>

            <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
            <template v-if="reserveGroups.length">
              <button ref="botonApartar" type="button" class="lau-boton lau-boton--primario lau-boton--ancho canasta__apartar" :disabled="confirming || cart.busy.value || horaPasada" @click="confirm">{{ confirming ? 'Apartando…' : paypalGroups.length ? 'Apartar el resto' : reserveGroups.length > 1 ? `Hacer ${reserveGroups.length} apartados` : 'Apartar' }}</button>
              <p class="canasta__letra">Acá no se cobra nada. Se ven en el campus y pagás cuando lo tenés en la mano.</p>
            </template>
            <p v-else class="canasta__letra">Pagás en PayPal. LaU revisa el precio y la tienda antes de cobrar.</p>
          </div>
        </div>
      </main>
    </ion-content>

    <ion-modal :is-open="!!payingGroup" :initial-breakpoint="1" :breakpoints="[0, 1]" @didDismiss="closePayment">
      <PayPalCheckoutSheet v-if="payingGroup" :items="payingLines" @close="closePayment" @paid="onPaid" @orders="goToOrders" />
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonIcon, IonModal, IonPage, alertController, onIonViewWillEnter } from '@ionic/vue'
import { add, alertCircle, logoPaypal, remove, trashOutline } from 'ionicons/icons'
import AppHeader from '@/components/AppHeader.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import CabezaMercado from '@/components/marketplace/CabezaMercado.vue'
import CuandoYDonde from '@/components/marketplace/CuandoYDonde.vue'
import PayPalCheckoutSheet from '@/components/marketplace/PayPalCheckoutSheet.vue'
import PiezaMercado from '@/components/marketplace/PiezaMercado.vue'
import ReciboMercado from '@/components/marketplace/ReciboMercado.vue'
import TiraProductos from '@/components/marketplace/TiraProductos.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import type { PayPalCapture } from '@/services/paypalCheckoutService'
import { cuantos, dinero } from '@/utils/mercado/textos'
import { leerVistos, vistos } from '@/utils/mercado/vistos'
import { estallar } from '@/utils/particulas'
import { avisar } from '@/utils/useAvisos'
import { cart, type CartGroup } from '@/utils/useCart'
import '@/theme/marketplace.css'

const router = useRouter()

const meetingPoint = ref('')
const meetingAt = ref('')
const note = ref('')
const confirming = ref(false)
const error = ref('')
const botonApartar = ref<HTMLElement | null>(null)
const horaPasada = computed(() => Boolean(meetingAt.value) && new Date(meetingAt.value).getTime() <= Date.now())

// Tiendas que cobran con PayPal: un pago por tienda. El resto se aparta (se paga al recibir).
const paypalGroups = computed(() => cart.bySeller.value.filter(group => group.accepts_paypal))
const reserveGroups = computed(() => cart.bySeller.value.filter(group => !group.accepts_paypal))
const paypalTotal = computed(() => paypalGroups.value.reduce((total, group) => total + group.subtotal, 0))
const reserveTotal = computed(() => reserveGroups.value.reduce((total, group) => total + group.subtotal, 0))
// Primero, donde ya dijo que entrega quien vende
const puntos = computed(() => reserveGroups.value.flatMap(group => group.items.map(item => item.delivery_point)))

const payingGroup = ref<CartGroup | null>(null)
const payingLines = computed(() => payingGroup.value?.items.map(item => ({ product_id: item.product_id, quantity: item.quantity })) ?? [])
let paidGroup = false

async function payGroup(group: CartGroup) {
  error.value = ''
  const issues = await cart.revalidate()
  if (issues?.some(issue => group.items.some(item => item.product_id === issue.product_id))) {
    error.value = 'Revisá los avisos de arriba antes de pagar.'
    return
  }
  // Tras revalidar, el grupo se vuelve a leer por si cambió la tienda o el método de pago.
  const fresh = cart.bySeller.value.find(entry => entry.seller_id === group.seller_id)
  if (!fresh?.accepts_paypal) {
    error.value = 'Esta tienda ya no cobra con PayPal. Podés apartar sus productos.'
    return
  }
  paidGroup = false
  payingGroup.value = fresh
}

/** PayPal confirmó el pago: esos productos salen del carrito. */
async function onPaid(_capture: PayPalCapture) {
  paidGroup = true
  for (const item of payingGroup.value?.items ?? []) await cart.remove(item.product_id)
}

function closePayment() {
  payingGroup.value = null
  if (paidGroup && cart.isEmpty.value) router.replace('/tabs/marketplace/orders')
}

function goToOrders() {
  payingGroup.value = null
  router.replace('/tabs/marketplace/orders')
}

async function confirmClear() {
  const alert = await alertController.create({
    header: '¿Vaciar la canasta?',
    message: 'Sale todo lo que agregaste.',
    buttons: [{ text: 'Conservar', role: 'cancel' }, { text: 'Vaciar', role: 'destructive', handler: () => { void cart.clear() } }],
  })
  await alert.present()
}

/*
 * El identificador del intento se conserva mientras no cambie lo que se aparta: si la red se cae después de que el
 * servidor lo recibió, tocar de nuevo devuelve los mismos apartados en vez de crear otros.
 */
let intento = { firma: '', uuid: '' }
function uuidDe(datos: unknown): string {
  const firma = JSON.stringify(datos)
  if (intento.firma !== firma) intento = { firma, uuid: crypto.randomUUID() }
  return intento.uuid
}

async function confirm() {
  if (confirming.value || horaPasada.value) return
  confirming.value = true
  error.value = ''

  try {
    // Última revalidación antes de mandar: si algo cambió, se avisa y no se aparta.
    const issues = await cart.revalidate()
    if (issues?.length) {
      error.value = 'Algo cambió desde que lo agregaste. Mirá los avisos y confirmá de nuevo.'
      return
    }

    // Solo se apartan los productos de vendedores sin PayPal; los de PayPal se pagan arriba.
    const reserved = reserveGroups.value.flatMap(group => group.items)
    if (!reserved.length) return
    const datos = {
      items: reserved.map(item => ({ product_id: item.product_id, quantity: item.quantity })),
      meeting_point: meetingPoint.value.trim() || null,
      meeting_at: meetingAt.value ? new Date(meetingAt.value).toISOString() : null,
      note: note.value.trim() || null,
    }
    const orders = await marketplaceService.createOrders({ uuid_cliente: uuidDe(datos), ...datos })

    estallar(botonApartar.value, { stickers: ['estrella', 'corazon', 'rayo'] as never[], cantidad: 26 })
    intento = { firma: '', uuid: '' }
    for (const item of reserved) await cart.remove(item.product_id)
    meetingPoint.value = meetingAt.value = note.value = ''
    avisar(orders.length > 1 ? `Listo: ${orders.length} apartados. Coordiná con cada quien por el chat.` : 'Apartado. Coordiná la entrega por el chat.')
    // Si quedan tiendas con PayPal por pagar, la persona se queda en el carrito.
    if (cart.isEmpty.value) router.replace('/tabs/marketplace/orders')
  } catch (e) {
    error.value = marketplaceError(e, 'No pudimos completar el apartado.')
    await cart.revalidate()
  } finally {
    confirming.value = false
  }
}

onMounted(() => cart.initialize())
onIonViewWillEnter(async () => { leerVistos(); await cart.initialize(); await cart.revalidate() })
</script>

<style scoped>
.canasta__cosas, .canasta__cierre { display: grid; gap: 16px; min-width: 0; align-content: start; }
.canasta__cierre { margin-top: 22px; }
.canasta__aviso { display: flex; align-items: center; gap: 10px; margin: 0; padding: 10px 14px; border-radius: 18px; background: var(--lau-encuesta-suave); color: var(--lau-encuesta-texto); font-weight: 600; line-height: 1.3; } .canasta__aviso ion-icon { flex: none; font-size: 1.375rem; } .canasta__aviso span { flex: 1; }
.bolsa { padding: 14px; border-radius: 28px; background: var(--lau-superficie); }
.bolsa header { display: flex; align-items: center; gap: 10px; min-height: 40px; margin-bottom: 6px; }
.bolsa header img { border-radius: 11px; object-fit: cover; } .bolsa header .pieza-mercado { flex: none; width: 36px; }
.bolsa h2 { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 1.125rem; }
.bolsa__pago { display: inline-flex; align-items: center; gap: 5px; flex: none; color: var(--lau-tinta-2); font-size: 0.875rem; } .bolsa__pago.es-paypal { padding: 3px 10px; border-radius: 999px; background: #ffd23f; color: #172033; font-weight: 650; }
.bolsa ul { position: relative; margin: 0; padding: 0; list-style: none; }
.bolsa__pagar { width: 100%; min-height: 50px; margin-top: 8px; background: #ffd23f !important; color: #172033; }
.cosa { display: flex; gap: 14px; padding: 10px 0; } .cosa + .cosa { border-top: 1px solid var(--lau-linea); } .cosa > div { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.cosa__foto { position: relative; display: grid; place-items: center; flex: none; width: 88px; height: 88px; border-radius: 18px; background: var(--lau-superficie-2); overflow: hidden; } .cosa__foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .cosa__foto .pieza-mercado { width: 60%; }
.cosa__nombre { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; color: inherit; font-weight: 600; line-height: 1.28; text-decoration: none; overflow-wrap: anywhere; }
.cosa__pie { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; } .cosa__pie strong { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.1875rem; }
.cosa__tope { color: var(--lau-tinta-2); font-size: 0.875rem; text-align: right; }
.paso { display: inline-flex; align-items: center; border-radius: 999px; background: var(--lau-superficie-2); } .paso button { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--lau-tinta); font-size: 1.25rem; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); } .paso button:active { transform: scale(0.8); } .paso button:disabled { opacity: 0.35; cursor: default; }
.paso output { min-width: 22px; font-weight: 700; text-align: center; }
.cosa-leave-active { position: absolute; width: 100%; transition: transform 300ms var(--lau-desliza), opacity 200ms ease; } .cosa-leave-to { transform: translateX(60px) rotate(4deg); opacity: 0; } .cosa-move { transition: transform 360ms var(--lau-asiento); }
.aviso-enter-active { transition: transform 400ms var(--lau-asiento), opacity 160ms ease; } .aviso-enter-from { transform: translateY(-20px) scale(0.94); opacity: 0; }
.canasta__vaciar { justify-self: start; color: var(--lau-tinta-2); }
.canasta__plan { display: grid; gap: 16px; padding: 18px; border-radius: 28px; background: var(--lau-superficie); }
.canasta__nota span { display: block; margin-bottom: 6px; font-family: var(--lau-titular); font-weight: 650; font-size: 1.0625rem; } .canasta__nota textarea { resize: none; }
.canasta__recibo { rotate: -1deg; } .canasta__recibo dl { display: grid; gap: 8px; margin: 0; } .canasta__recibo dl div { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; } .canasta__recibo dt { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .canasta__recibo dd { flex: none; margin: 0; font-weight: 650; font-variant-numeric: tabular-nums; }
.canasta__recibo .es-corte, .canasta__recibo .es-total { padding-top: 10px; border-top: 2px dashed #b9b2a2; } .canasta__recibo .es-total { font-weight: 650; } .canasta__recibo .es-total dd { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.875rem; line-height: 1; }
.canasta__apartar { min-height: 56px; font-size: 1.125rem; } .canasta__letra { margin: 0; color: var(--lau-tinta-2); font-size: 0.9375rem; line-height: 1.4; text-align: center; }
@media (min-width: 1100px) { .canasta__dos { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(320px, 1fr); gap: 32px; align-items: start; } .canasta__cierre { position: sticky; top: 20px; margin-top: 0; } .bolsa { padding: 20px; } .cosa__foto { width: 104px; height: 104px; } }
@media (min-width: 768px) and (max-width: 1099px) { .mercado.canasta { max-width: 720px; } }
</style>
