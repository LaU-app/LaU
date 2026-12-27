<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IonPage, IonContent, IonIcon, IonRefresher, IonRefresherContent, IonInfiniteScroll,
  IonInfiniteScrollContent, IonFab, IonFabButton, IonModal, actionSheetController,
} from '@ionic/vue'
import { add as mas, chevronDown, close, heart, mapOutline, optionsOutline, schoolOutline, searchOutline, sparkles } from 'ionicons/icons'
import campusService, { campusLabel, type Campus } from '@/services/campusService'
import AppHeader from '@/components/AppHeader.vue'
import CategoryScroller from '@/components/marketplace/CategoryScroller.vue'
import ColgadosMercado from '@/components/marketplace/ColgadosMercado.vue'
import FiltrosMercado from '@/components/marketplace/FiltrosMercado.vue'
import InvitacionPuesto from '@/components/marketplace/InvitacionPuesto.vue'
import PayPalCheckoutSheet from '@/components/marketplace/PayPalCheckoutSheet.vue'
import ProductCard from '@/components/marketplace/ProductCard.vue'
import SmartSearchResults from '@/components/marketplace/SmartSearchResults.vue'
import TiraProductos from '@/components/marketplace/TiraProductos.vue'
import ToldoMercado from '@/components/marketplace/ToldoMercado.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import smartShoppingService, { type SmartPlan } from '@/services/smartShoppingService'
import { CheckoutError } from '@/services/paypalCheckoutService'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { alCarrito } from '@/utils/mercado/acciones'
import { cargarFavoritos, favoritos } from '@/utils/mercado/favoritos'
import { VACIOS, cuantosPuestos, paraApi, rangoDe, type Filtros } from '@/utils/mercado/filtros'
import { puestoDe } from '@/utils/mercado/piezas'
import { ESTADOS, cuantos } from '@/utils/mercado/textos'
import { borrarVistos, leerVistos, vistos } from '@/utils/mercado/vistos'
import { entrarDesde } from '@/utils/movimiento'
import { openProductForm } from '@/utils/productForm'
import { useStudyScreen } from '@/utils/useStudyScreen'
import { useTamano } from '@/utils/useTamano'
import type { Product, ProductCategory, ProductFacets } from '@/types/marketplace'
import '@/theme/marketplace.css'

const router = useRouter()
const route = useRoute()
const { cabeContexto } = useTamano()

const products = ref<Product[]>([])
const facetas = ref<ProductFacets | null>(null)
const loading = ref(true)
const error = ref('')
const page = ref(1)
const lastPage = ref(1)
const total = ref<number | null>(null)

// Campus: en LaU todo se entrega dentro de un campus. Por defecto se ve el de la persona.
const campusFromRoute = () => {
  const value = Number(route.query.campus)
  return Number.isInteger(value) && value > 0 ? value : null
}
const f = reactive<Filtros>({ ...VACIOS(), campus: campusFromRoute() })
const cambiar = (nuevos: Partial<Filtros>) => Object.assign(f, nuevos)
const campuses = ref<Campus[]>([])
const myCampusId = ref<number | null>(null)
const currentCampus = computed(() => campuses.value.find(c => c.id === f.campus) ?? null)
const categorias = ref<ProductCategory[]>([])
const categoria = computed(() => categorias.value.find(c => c.slug === f.categoria) ?? null)
const puesto = computed(() => puestoDe(categoria.value))
const colgados = computed(() => (categoria.value ? [puesto.value.pieza, 'precio', 'estrella'] : ['canasta', 'camiseta', 'audifonos']))
const puestos = computed(() => cuantosPuestos(f))
const filtrosAbiertos = ref(false)

// Búsqueda inteligente: al buscar, la IA evalúa productos de comercios verificados y su
// resultado aparece arriba de los resultados normales del catálogo.
const searchInput = ref<HTMLInputElement | null>(null)
const ai = reactive<{ status: 'idle' | 'thinking' | 'done' | 'error'; query: string; plan: SmartPlan | null; error: string }>({
  status: 'idle', query: '', plan: null, error: '',
})
const checkout = ref<{ productId: number; decisionId: number } | null>(null)
let aiRequest = 0

async function smartSearch(text?: string) {
  const query = (text ?? f.buscar).trim()
  if (query.length < 3) return
  searchInput.value?.blur()
  const id = ++aiRequest
  Object.assign(ai, { status: 'thinking', query, plan: null, error: '' })
  try {
    const plan = await smartShoppingService.plan(query)
    if (id === aiRequest) Object.assign(ai, { status: 'done', plan })
  } catch (e) {
    if (id === aiRequest) Object.assign(ai, { status: 'error', error: e instanceof CheckoutError ? e.message : 'No pudimos completar la búsqueda.' })
  }
}

function dismissSmartSearch() {
  aiRequest++
  Object.assign(ai, { status: 'idle', plan: null, error: '' })
}

const buy = (productId: number, decisionId: number) => { checkout.value = { productId, decisionId } }
function goToOrders() {
  checkout.value = null
  router.push('/tabs/marketplace/orders')
}

onMounted(() => {
  // Enlaces con ?q= (p. ej. desde la ruta anterior del asistente) inician la búsqueda inteligente.
  const q = typeof route.query.q === 'string' ? route.query.q.trim() : ''
  if (q.length >= 3) {
    f.buscar = q
    void smartSearch(q)
  }
})

let request = 0
let arrancado = false
let debounce: ReturnType<typeof setTimeout> | undefined

async function load(append = false) {
  const id = ++request
  loading.value = true
  error.value = ''
  // La primera vez se espera a saber cuál es tu campus: así el catálogo no aparece entero y después se achica
  if (!arrancado) {
    await Promise.race([campusListos, new Promise((listo) => setTimeout(listo, 1500))])
    await nextTick()
    arrancado = true
    if (id !== request) return
  }
  const filtros = paraApi(f)
  if (!append) void contar(filtros)
  try {
    const result = await marketplaceService.products({ ...filtros, page: append ? page.value + 1 : 1 })
    if (id !== request) return
    const lista = Array.isArray(result?.data) ? result.data : []
    // Si alguien publica mientras se baja, una página puede repetir el último de la anterior
    const vistosYa = new Set(append ? products.value.map(p => p.id) : [])
    products.value = append ? [...products.value, ...lista.filter(p => !vistosYa.has(p.id))] : lista
    page.value = result.current_page
    lastPage.value = result.last_page
    total.value = result.total
  } catch (e) {
    if (id === request) error.value = marketplaceError(e, 'No pudimos cargar el Marketplace.')
  } finally {
    if (id === request) loading.value = false
  }
}
/** Los conteos son una ayuda: si no llegan, los filtros siguen funcionando sin números */
let conteo = 0
async function contar(filtros: ReturnType<typeof paraApi>) {
  const id = ++conteo
  const r = await marketplaceService.facets(filtros).catch(() => null)
  if (id === conteo && r?.price) facetas.value = r
}

async function more(event: CustomEvent) {
  await load(true)
  await (event.target as HTMLIonInfiniteScrollElement).complete()
}
async function refresh(event: CustomEvent) {
  await Promise.all([load(), cargarFavoritos(true)])
  await (event.target as HTMLIonRefresherElement).complete()
}

async function loadCampuses() {
  try {
    const map = await campusService.map()
    campuses.value = Array.isArray(map?.campuses) ? map.campuses : []
    myCampusId.value = map?.my_campus_id ?? null
    if (!campusFromRoute() && !tocoCampus) f.campus = myCampusId.value
  } catch { /* sin campus se muestra todo el catálogo */ }
}
let tocoCampus = false
const irACampus = (id: number | null) => { tocoCampus = true; f.campus = id }

async function chooseCampus() {
  const sheet = await actionSheetController.create({
    header: 'Campus de entrega',
    buttons: [
      ...campuses.value.map(c => ({
        text: `${campusLabel(c)}${c.id === myCampusId.value ? ' · el tuyo' : ''}${c.products_count ? ` (${c.products_count})` : ''}`,
        handler: () => irACampus(c.id),
      })),
      { text: 'Todos los campus', handler: () => irACampus(null) },
      { text: 'Cancelar', role: 'cancel' },
    ],
  })
  await sheet.present()
}
const open = (product: Product) => router.push(`/tabs/marketplace/product/${product.id}`)
const openById = (id: number) => router.push(`/tabs/marketplace/product/${id}`)
const add = (product: Product, origen: Element | null) => alCarrito(product, origen)

async function publish() {
  const { data } = await openProductForm()
  if (data?.created) await load()
}

/* Lo que está filtrando, con su forma de quitarlo */
const quitables = computed(() => [
  ...f.estados.map(e => ({ id: e, texto: ESTADOS[e], quitar: () => cambiar({ estados: f.estados.filter(x => x !== e) }) })),
  ...(rangoDe(f) ? [{ id: 'precio', texto: rangoDe(f), quitar: () => cambiar({ min: null, max: null }) }] : []),
  ...(f.orden !== 'recientes' ? [{ id: 'orden', texto: f.orden === 'barato' ? 'Baratos primero' : 'Caros primero', quitar: () => cambiar({ orden: 'recientes' }) }] : []),
])
const filtrado = computed(() => Boolean(f.buscar.trim() || f.categoria || quitables.value.length))
const limpiar = () => { cambiar({ ...VACIOS(), campus: f.campus }) }
const titulo = computed(() => (f.buscar.trim() ? `Con «${f.buscar.trim()}»` : f.orden === 'barato' ? 'Lo más barato' : f.orden === 'caro' ? 'Lo más caro' : 'Recién llegado'))
const vacio = computed(() => {
  if (f.buscar.trim()) return { pieza: 'lupa', titulo: 'Ni debajo del mostrador', texto: `Nadie vende «${f.buscar.trim()}» con esos filtros. Probá con otra palabra o en otro campus.` }
  if (filtrado.value) return { pieza: 'caja', titulo: 'Este puesto está vacío', texto: 'Con esos filtros no quedó nada. Aflojá alguno y aparece más.' }
  return { pieza: 'puesto', titulo: currentCampus.value ? `Nadie vende en ${campusLabel(currentCampus.value)}, todavía` : 'El mercadito está por abrir', texto: 'Ese libro que ya no usás puede ser lo primero.' }
})

/* Ritmo de la grilla: con dos columnas, una foto ancha cada cinco; con tres, una de dos por dos que cambia de lado */
const grilla = ref<HTMLElement | null>(null)
const columnas = ref(2)
let medidor: ResizeObserver | null = null
watch(grilla, (el) => {
  medidor?.disconnect()
  if (el) columnas.value = el.clientWidth >= 620 ? 3 : 2
  if (el && typeof ResizeObserver !== 'undefined') (medidor = new ResizeObserver(([e]) => requestAnimationFrame(() => { columnas.value = e.contentRect.width >= 620 ? 3 : 2 }))).observe(el)
})
onBeforeUnmount(() => medidor?.disconnect())
const ciclo = computed(() => (columnas.value === 3 ? 6 : 5))
const formaDe = (i: number): 'normal' | 'ancha' | 'grande' => {
  const n = i % ciclo.value, vuelta = Math.floor(i / ciclo.value)
  if (columnas.value === 2) return n === 0 && products.value.length > 2 ? 'ancha' : 'normal'
  return n === vuelta % 2 && (vuelta + 1) * 6 <= products.value.length ? 'grande' : 'normal'
}
const corte = computed(() => Math.min(ciclo.value, products.value.length) - 1)
const corteInvitacion = computed(() => (products.value.length >= ciclo.value * 2 ? ciclo.value * 2 - 1 : -1))

const texto = ref<HTMLElement | null>(null)
watch(() => f.categoria, () => entrarDesde(texto.value, 1))
watch(() => f.buscar, (value) => {
  clearTimeout(debounce)
  debounce = setTimeout(() => { void load() }, 350)
  // Al borrar la búsqueda desaparece también la sección inteligente.
  if (!value.trim() && ai.status !== 'idle') dismissSmartSearch()
})
watch(() => [f.categoria, f.campus, f.estados, f.min, f.max, f.orden], () => {
  if (!arrancado) return
  clearTimeout(debounce)
  debounce = setTimeout(() => { void load() }, 90)
})
// Desde el mapa: /tabs/marketplace?campus=ID (la vista sigue montada en las pestañas).
watch(() => route.query.campus, () => {
  const fromRoute = campusFromRoute()
  if (fromRoute) irACampus(fromRoute)
})
const campusListos = loadCampuses()
void cargarFavoritos()

useStudyScreen(() => { leerVistos(); return load() }, ['marketplace'])
</script>

<template>
  <ion-page class="market-ui marketplace-page">
    <AppHeader/>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh"><ion-refresher-content pulling-text="Soltá para actualizar" refreshing-spinner="crescent"/></ion-refresher>
      <main class="mercado con-lateral" :style="{ '--puesto': puesto.color }">
        <div class="mercado__centro">
          <header class="portada">
            <ToldoMercado :color="puesto.color" :n="cabeContexto ? 19 : 11"/>
            <ColgadosMercado :piezas="colgados"/>
            <div ref="texto" class="portada__texto">
              <h1>{{ categoria ? categoria.name : 'El mercadito de tu U' }}</h1>
              <p>{{ categoria ? puesto.frase || categoria.description : 'Cosas de gente de tu campus. Se entregan ahí mismo.' }}</p>
            </div>
          </header>

          <!-- Al escribir se filtra el catálogo; al buscar (Enter o el destello) la IA evalúa lo que necesitás -->
          <form class="buscador" role="search" :class="{ pensando: ai.status === 'thinking' }" @submit.prevent="smartSearch()">
            <ion-icon :icon="searchOutline" aria-hidden="true"/>
            <input ref="searchInput" v-model="f.buscar" type="search" aria-label="Buscá o describí lo que necesitás" placeholder="Buscá o describí qué necesitás" enterkeyhint="search"/>
            <button type="submit" :disabled="f.buscar.trim().length < 3 || ai.status === 'thinking'" aria-label="Buscar con inteligencia artificial"><ion-icon :icon="sparkles" aria-hidden="true"/></button>
          </form>

          <!-- Todo se entrega dentro de un campus -->
          <div class="lugar">
            <button type="button" class="lau-chip lugar__campus" @click="chooseCampus"><ion-icon :icon="schoolOutline" aria-hidden="true"/><span>{{ currentCampus ? campusLabel(currentCampus) : 'Todos los campus' }}</span><ion-icon :icon="chevronDown" aria-hidden="true"/></button>
            <router-link class="lau-chip" to="/tabs/marketplace/mapa" aria-label="Mapa de campus"><ion-icon :icon="mapOutline" aria-hidden="true"/><span class="lugar__mapa">Mapa</span></router-link>
            <router-link class="lau-chip lugar__guardados" to="/tabs/marketplace/favoritos" :aria-label="`Guardados: ${favoritos.total.value}`"><ion-icon :icon="heart" aria-hidden="true"/><NumeroVivo :valor="favoritos.total.value" aria-hidden="true"/></router-link>
          </div>

          <CategoryScroller v-model:selected="f.categoria" @lista="categorias = $event"/>

          <SmartSearchResults v-if="ai.status !== 'idle'" :status="ai.status" :plan="ai.plan" :error="ai.error"
            @dismiss="dismissSmartSearch" @retry="smartSearch(ai.query)" @open="openById" @buy="buy"/>

          <div class="rotulo">
            <h2>{{ titulo }}</h2>
            <span v-if="total !== null" class="rotulo__total"><NumeroVivo :valor="total"/><span class="solo-lector"> productos</span></span>
            <button v-if="!cabeContexto" type="button" class="lau-boton rotulo__filtrar" aria-label="Filtrar" @click="filtrosAbiertos = true"><ion-icon :icon="optionsOutline" aria-hidden="true"/><span class="rotulo__texto">Filtrar</span><span v-if="puestos" class="lau-contador">{{ puestos }}</span></button>
          </div>
          <TransitionGroup v-if="quitables.length" name="quitable" tag="div" class="quitables">
            <button v-for="q in quitables" :key="q.id" type="button" class="lau-chip" :aria-label="`Quitar filtro ${q.texto}`" @click="q.quitar"><span>{{ q.texto }}</span><ion-icon :icon="close" aria-hidden="true"/></button>
          </TransitionGroup>

          <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="load()">Reintentar</button></p>
          <div v-if="loading && !products.length" class="product-grid" aria-hidden="true"><i v-for="n in 5" :key="n" class="lau-esqueleto mercado__hueco" :class="{ 'es-ancha': n === 1 && columnas === 2 }"/></div>
          <VacioMercado v-else-if="!products.length && !error" :key="vacio.titulo" v-bind="vacio" :accion="filtrado ? 'Quitar filtros' : f.campus ? 'Ver todos los campus' : 'Publicar algo'" @accion="filtrado ? limpiar() : f.campus ? irACampus(null) : publish()"/>

          <div v-else ref="grilla" class="product-grid" :class="{ 'de-tres': columnas === 3, esperando: loading }" :aria-busy="loading">
            <template v-for="(product, i) in products" :key="product.id">
              <ProductCard v-asoma :product="product" :forma="formaDe(i)" @open="open" @add="add"/>
              <TiraProductos v-if="i === corte && vistos.length && !filtrado" class="product-grid__fila" titulo="Volvé a mirarlos" :productos="vistos">
                <template #accion><button type="button" class="lau-boton lau-boton--texto" @click="borrarVistos">Borrar</button></template>
              </TiraProductos>
              <InvitacionPuesto v-if="i === corteInvitacion && !cabeContexto" class="product-grid__fila" @abrir="router.push('/tabs/marketplace/empresa')"/>
            </template>
          </div>

          <ion-infinite-scroll :disabled="page >= lastPage" threshold="500px" @ionInfinite="more">
            <ion-infinite-scroll-content loading-spinner="crescent"/>
          </ion-infinite-scroll>
        </div>

        <aside v-if="cabeContexto" class="mercado__lateral" aria-label="Filtros">
          <div class="mercado__panel"><FiltrosMercado :modelo="f" :facetas="facetas" :campus="campuses" :mi-campus="myCampusId" @cambiar="(n) => ('campus' in n ? irACampus(n.campus ?? null) : cambiar(n))"/></div>
          <InvitacionPuesto @abrir="router.push('/tabs/marketplace/empresa')"/>
        </aside>
      </main>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end" class="market-fab">
        <ion-fab-button aria-label="Publicar un producto" @click="publish"><ion-icon :icon="mas" aria-hidden="true"/></ion-fab-button>
      </ion-fab>
    </ion-content>

    <ion-modal class="mercado-hoja" :is-open="filtrosAbiertos" aria-label="Filtros" @didDismiss="filtrosAbiertos = false">
      <div class="mercado-hoja__caja">
        <header><h2>Filtrar</h2><button v-if="puestos" type="button" class="lau-boton lau-boton--texto" @click="cambiar({ estados: [], min: null, max: null, orden: 'recientes' })">Limpiar</button><button type="button" class="lau-icono" aria-label="Cerrar" @click="filtrosAbiertos = false"><ion-icon :icon="close" aria-hidden="true"/></button></header>
        <FiltrosMercado class="mercado-hoja__cuerpo" :modelo="f" :facetas="facetas" :campus="campuses" :mi-campus="myCampusId" @cambiar="(n) => ('campus' in n ? irACampus(n.campus ?? null) : cambiar(n))"/>
        <footer><button type="button" class="lau-boton lau-boton--primario lau-boton--ancho" @click="filtrosAbiertos = false">{{ total ? `Ver ${cuantos(total, 'cosa', 'cosas')}` : 'No hay nada así' }}</button></footer>
      </div>
    </ion-modal>

    <ion-modal :is-open="checkout !== null" :initial-breakpoint="1" :breakpoints="[0, 1]" @didDismiss="checkout = null">
      <PayPalCheckoutSheet v-if="checkout" :product-id="checkout.productId" :decision-id="checkout.decisionId"
        @close="checkout = null" @orders="goToOrders"/>
    </ion-modal>
  </ion-page>
</template>

<style scoped>
.portada { position: relative; margin-inline: calc(var(--orilla) * -1); }
.portada__texto { position: relative; max-width: 262px; min-height: 152px; padding: 26px 0 14px var(--orilla); pointer-events: none; }
.portada h1 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 2.375rem; line-height: 1.02; letter-spacing: 0; }
.portada p { max-width: 25ch; margin: 10px 0 0; color: var(--lau-tinta-2); line-height: 1.35; }
.buscador { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 0 6px 0 16px; border: 1.5px solid var(--lau-linea-fuerte); border-radius: 999px; background: var(--lau-superficie); transition: border-color 160ms ease, box-shadow 160ms ease; }
.buscador:focus-within { border-color: var(--lau-accion); box-shadow: 0 0 0 4px rgba(var(--lau-accion-rgb), 0.18); }
.buscador > ion-icon { flex: none; font-size: 1.375rem; color: var(--lau-tinta-2); }
.buscador input { flex: 1; min-width: 0; height: 52px; padding: 0; border: 0; outline: none; background: none; color: var(--lau-tinta); font-size: 1rem; text-overflow: ellipsis; }
.buscador input::placeholder { color: var(--lau-tinta-3); opacity: 1; } .buscador input::-webkit-search-cancel-button { display: none; }
.buscador button { display: grid; place-items: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--lau-marca); color: #fff; font-size: 1.25rem; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva), background-color 160ms ease, color 160ms ease; }
.buscador button:active { transform: scale(0.88); } .buscador button:disabled { background: var(--lau-superficie-2); color: var(--lau-tinta-3); cursor: default; }
.buscador.pensando button { background: var(--lau-marca); color: #fff; } .buscador.pensando button ion-icon { animation: destello 900ms ease-in-out infinite alternate; }
@keyframes destello { from { transform: rotate(-14deg) scale(0.82); } to { transform: rotate(16deg) scale(1.16); } }
.lugar { display: flex; gap: 8px; margin-top: 12px; }
.lugar .lau-chip { flex: none; text-decoration: none; } .lugar ion-icon { flex: none; font-size: 1.125rem; }
.lugar__campus { flex: 0 1 auto !important; min-width: 0; } .lugar__campus span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--lau-tinta); }
.lugar__guardados { margin-left: auto; } .lugar__guardados ion-icon { color: #e0275a; }
.rotulo { display: flex; align-items: center; gap: 10px; min-height: 44px; margin: 14px 0 12px; }
.rotulo h2 { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; letter-spacing: 0; }
.rotulo__total { flex: none; padding: 2px 10px; border-radius: 999px; background: var(--lau-superficie-2); color: var(--lau-tinta-2); font-weight: 650; font-size: 0.9375rem; }
.rotulo__filtrar { flex: none; margin-left: auto; }
.quitables { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; } .quitables .lau-chip { background: var(--lau-tinta); border-color: var(--lau-tinta); color: var(--lau-papel); }
.quitable-enter-active, .quitable-leave-active { transition: transform 260ms var(--lau-asiento), opacity 160ms ease; } .quitable-enter-from, .quitable-leave-to { transform: scale(0.7); opacity: 0; }
.product-grid.esperando { opacity: 0.55; transition: opacity 160ms ease 120ms; }
/*
 * El botón de publicar vive en el ion-content, debajo del menú flotante. Se coloca encima de él con el espacio
 * compartido --lau-nav-space (alto + separación + safe area), que vale 0 cuando Ionic oculta el menú por el teclado.
 */
.marketplace-page { --market-fab-size: 60px; --market-fab-gap: 16px; }
.market-fab { bottom: calc(var(--lau-nav-space, 0px) + var(--market-fab-gap)); right: calc(15px + var(--ion-safe-area-right, 0px)); }
.market-fab ion-fab-button { --background: var(--lau-marca); --background-activated: var(--lau-marca-fuerte); --background-hover: var(--lau-marca-fuerte); --color: #fff; --box-shadow: 0 8px 20px -4px rgba(11, 6, 28, 0.5); width: var(--market-fab-size); height: var(--market-fab-size); font-size: 1.125rem; transition: transform 0.15s ease; }
.market-fab ion-fab-button.ion-activated { transform: scale(0.9); }
/* La última tarjeta siempre queda por encima del botón y del menú */
.marketplace-page ion-content { --padding-bottom: calc(var(--lau-nav-space, 0px) + var(--market-fab-gap) * 2 + var(--market-fab-size)) !important; }
.marketplace-page .mercado { padding-bottom: 0; }
@media (max-width: 479px) { .lugar__mapa { display: none; } }
@media (max-width: 374px) { .rotulo__texto { display: none; } .portada h1 { font-size: 2rem; } .portada__texto { max-width: 220px; } }
@media (min-width: 768px) {
  .portada { margin-inline: 0; } .portada__texto { max-width: 400px; min-height: 196px; padding: 38px 0 22px 4px; }
  .portada h1 { font-size: 3.25rem; } .portada p { font-size: 1.125rem; }
}
@media (prefers-reduced-motion: reduce) { .market-fab ion-fab-button { transition: none; } .buscador.pensando button ion-icon { animation: none; } }
</style>
