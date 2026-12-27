<template>
  <ion-page class="market-ui">
    <AppHeader />
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refrescar"><ion-refresher-content pulling-text="Soltá para actualizar" refreshing-spinner="crescent" /></ion-refresher>
      <main class="mercado">
        <CabezaMercado titulo="Lo que te guardaste" :texto="productos.length ? 'Solo lo ves vos. Quien vende ve cuántos, nunca quién.' : ''" pieza="corazon" volver />
        <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="cargar()">Reintentar</button></p>
        <div v-if="cargando && !productos.length" class="product-grid" aria-hidden="true"><i v-for="n in 4" :key="n" class="lau-esqueleto mercado__hueco" /></div>
        <VacioMercado v-else-if="!productos.length && !error" pieza="ojos" titulo="Mucho mirar, nada guardado" texto="Tocá el corazón de algo que te guste y te espera acá, en cualquier teléfono donde entrés." accion="Ir al mercadito" @accion="router.push('/tabs/marketplace')" />
        <TransitionGroup v-else name="guardado" tag="div" class="product-grid guardados">
          <ProductCard v-for="p in productos" :key="p.id" :product="p" @open="router.push(`/tabs/marketplace/product/${p.id}`)" @add="(x, desde) => alCarrito(x, desde)" @favorito="quitar" />
        </TransitionGroup>
        <ion-infinite-scroll :disabled="pagina >= ultima" threshold="400px" @ionInfinite="mas"><ion-infinite-scroll-content loading-spinner="crescent" /></ion-infinite-scroll>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonInfiniteScroll, IonInfiniteScrollContent, IonPage, IonRefresher, IonRefresherContent, onIonViewWillEnter } from '@ionic/vue'
import AppHeader from '@/components/AppHeader.vue'
import CabezaMercado from '@/components/marketplace/CabezaMercado.vue'
import ProductCard from '@/components/marketplace/ProductCard.vue'
import VacioMercado from '@/components/marketplace/VacioMercado.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { alCarrito } from '@/utils/mercado/acciones'
import { cargarFavoritos, favoritos } from '@/utils/mercado/favoritos'
import { avisar } from '@/utils/useAvisos'
import type { Product } from '@/types/marketplace'
import '@/theme/marketplace.css'

const router = useRouter()
const productos = ref<Product[]>([])
const cargando = ref(true)
const error = ref('')
const pagina = ref(1)
const ultima = ref(1)

async function cargar(agregar = false) {
  cargando.value = true
  error.value = ''
  try {
    const r = await marketplaceService.favorites(agregar ? pagina.value + 1 : 1)
    const lista = Array.isArray(r?.data) ? r.data : []
    productos.value = agregar ? [...productos.value, ...lista.filter((p) => !productos.value.some((x) => x.id === p.id))] : lista
    pagina.value = r.current_page
    ultima.value = r.last_page
  } catch (e) { error.value = marketplaceError(e, 'No pudimos traer lo guardado.') } finally { cargando.value = false }
}
/** Se va de la lista en el momento, con la salida a mano por si fue sin querer */
function quitar(p: Product, guardado: boolean) {
  if (guardado) return
  const i = productos.value.findIndex((x) => x.id === p.id)
  if (i < 0) return
  productos.value.splice(i, 1)
  avisar('Lo quitaste de guardados.', { accion: { texto: 'Deshacer', alTocar: async () => { if (await favoritos.alternar(p.id)) productos.value.splice(Math.min(i, productos.value.length), 0, p) } } as unknown as null })
}
async function mas(e: CustomEvent) { await cargar(true); await (e.target as HTMLIonInfiniteScrollElement).complete() }
async function refrescar(e: CustomEvent) { await Promise.all([cargar(), cargarFavoritos(true)]); await (e.target as HTMLIonRefresherElement).complete() }
onIonViewWillEnter(() => { void cargarFavoritos(); void cargar() })
</script>

<style scoped>
@media (min-width: 768px) { .guardados { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 1300px) { .guardados { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.guardado-move { transition: transform 420ms var(--lau-asiento); }
.guardado-leave-active { position: absolute; width: calc(50% - 24px); transition: transform 260ms var(--lau-desliza), opacity 200ms ease; } .guardado-leave-to { transform: scale(0.7) rotate(-8deg); opacity: 0; }
.guardados { position: relative; }
</style>
