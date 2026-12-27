<template>
  <section class="mias" aria-labelledby="mias-titulo">
    <header><h2 id="mias-titulo">Tus publicaciones</h2>
      <div v-marca:blanca class="mias__cual" role="group" aria-label="Cuáles ver">
        <button type="button" :aria-pressed="estado === 'active'" @click="estado = 'active'">A la venta</button><button type="button" :aria-pressed="estado === 'paused'" @click="estado = 'paused'">En pausa</button>
      </div>
    </header>
    <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="cargar()">Reintentar</button></p>
    <div v-else-if="cargando && !lista.length" role="status"><span class="solo-lector">Cargando publicaciones</span><span v-for="n in 3" :key="n" class="lau-esqueleto mias__hueco" /></div>
    <p v-else-if="!lista.length" class="mias__nada">{{ estado === 'active' ? 'No tenés nada a la venta.' : 'Lo que pausés espera acá, sin que nadie lo vea.' }} <button v-if="estado === 'active'" type="button" class="lau-boton lau-boton--texto" @click="$emit('publicar')">Publicar algo</button></p>
    <TransitionGroup v-else name="mia" tag="ul">
      <li v-for="p in lista" :key="p.id" :class="{ ocupada: ocupado === p.id }">
        <component :is="p.status === 'active' ? 'router-link' : 'span'" class="mias__foto" :to="p.status === 'active' ? `/tabs/marketplace/product/${p.id}` : undefined" tabindex="-1" aria-hidden="true"><PiezaMercado :id="puestoDe(p.category).pieza" /><img v-if="p.images[0]" :src="p.images[0].url" alt="" loading="lazy" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" /></component>
        <div class="mias__datos">
          <h3>{{ p.name }}</h3>
          <p><strong>{{ precio(p.price) }}</strong><span v-if="p.favorites_count"><ion-icon :icon="heart" aria-hidden="true" /><span class="solo-lector">Guardado por </span>{{ p.favorites_count }}</span><span v-if="p.pending_count" class="es-espera">{{ p.pending_count === 1 ? '1 por entregar' : `${p.pending_count} por entregar` }}</span></p>
          <div class="mias__stock" role="group" :aria-label="`Existencias de ${p.name}`">
            <button type="button" :disabled="p.stock < 1 || ocupado === p.id" aria-label="Quitar una unidad" @click="stock(p, -1)"><ion-icon :icon="remove" aria-hidden="true" /></button>
            <output :class="{ 'es-cero': !p.stock }"><NumeroVivo :valor="p.stock" /></output>
            <button type="button" :disabled="ocupado === p.id" aria-label="Sumar una unidad" @click="stock(p, 1)"><ion-icon :icon="add" aria-hidden="true" /></button>
            <span>{{ !p.stock ? 'agotado' : p.stock === 1 ? 'queda' : 'quedan' }}</span>
          </div>
        </div>
        <button type="button" class="lau-icono" :aria-label="`Opciones de ${p.name}`" @click="opciones(p)"><ion-icon :icon="ellipsisHorizontal" aria-hidden="true" /></button>
      </li>
    </TransitionGroup>
    <button v-if="pagina < ultima" type="button" class="lau-boton lau-boton--ancho" :disabled="cargando" @click="cargar(true)">{{ cargando ? 'Trayendo…' : 'Ver más' }}</button>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { IonIcon, actionSheetController, alertController } from '@ionic/vue'
import { add, ellipsisHorizontal, heart, remove } from 'ionicons/icons'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import PiezaMercado from './PiezaMercado.vue'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { compartirProducto } from '@/utils/mercado/acciones'
import { puestoDe } from '@/utils/mercado/piezas'
import { precio } from '@/utils/mercado/textos'
import { openProductForm } from '@/utils/productForm'
import { avisar } from '@/utils/useAvisos'
import type { OwnProduct } from '@/types/marketplace'

const emit = defineEmits<{ (e: 'publicar' | 'cambio'): void }>()
const estado = ref<'active' | 'paused'>('active')
const lista = ref<OwnProduct[]>([])
const cargando = ref(true)
const error = ref('')
const ocupado = ref<number | null>(null)
const pagina = ref(1)
const ultima = ref(1)

let turno = 0
async function cargar(mas = false) {
  const mio = ++turno
  cargando.value = true
  error.value = ''
  try {
    const r = await marketplaceService.myProducts(mas ? pagina.value + 1 : 1, estado.value)
    if (mio !== turno) return
    const nuevos = Array.isArray(r?.data) ? r.data : []
    lista.value = mas ? [...lista.value, ...nuevos] : nuevos
    pagina.value = r.current_page
    ultima.value = r.last_page
  } catch (e) { if (mio === turno) error.value = marketplaceError(e, 'No pudimos traer tus publicaciones.') } finally { if (mio === turno) cargando.value = false }
}
watch(estado, () => { lista.value = []; void cargar() }, { immediate: true })
defineExpose({ cargar })

async function guardar(p: OwnProduct, cambios: Record<string, unknown>, listo?: string): Promise<boolean> {
  if (ocupado.value) return false
  ocupado.value = p.id
  try {
    await marketplaceService.updateProduct(p.id, cambios)
    if (listo) avisar(listo)
    emit('cambio')
    return true
  } catch (e) { avisar(marketplaceError(e, 'No se guardó el cambio.'), { error: true }); return false } finally { ocupado.value = null }
}
async function stock(p: OwnProduct, d: number) {
  const antes = p.stock
  p.stock = Math.max(0, antes + d)
  if (!(await guardar(p, { stock: p.stock }))) p.stock = antes
}
const sacar = (id: number) => { lista.value = lista.value.filter((x) => x.id !== id) }
async function editar(p: OwnProduct) {
  const { data } = await openProductForm(p)
  if (data?.updated) { await cargar(); emit('cambio') }
}
async function pausar(p: OwnProduct) {
  const a = p.status === 'active' ? 'paused' : 'active'
  if (await guardar(p, { status: a }, a === 'paused' ? 'En pausa: ya nadie lo ve.' : 'De nuevo a la venta.')) sacar(p.id)
}
async function borrar(p: OwnProduct) {
  const alerta = await alertController.create({
    header: '¿Borrar la publicación?',
    message: p.pending_count ? 'Lo que ya te apartaron sigue en pie y tenés que entregarlo.' : 'Si solo querés esconderla, ponela en pausa.',
    buttons: [{ text: 'Conservar', role: 'cancel' }, { text: 'Borrar', role: 'destructive', handler: () => { void (async () => {
      ocupado.value = p.id
      try { await marketplaceService.deleteProduct(p.id); sacar(p.id); avisar('Publicación borrada.'); emit('cambio') } catch (e) { avisar(marketplaceError(e, 'No se pudo borrar.'), { error: true }) } finally { ocupado.value = null }
    })() } }],
  })
  await alerta.present()
}
async function opciones(p: OwnProduct) {
  const hoja = await actionSheetController.create({ header: p.name, buttons: [
    { text: 'Editar', handler: () => { void editar(p) } },
    { text: p.status === 'active' ? 'Poner en pausa' : 'Volver a la venta', handler: () => { void pausar(p) } },
    ...(p.status === 'active' ? [{ text: 'Compartir', handler: () => { void compartirProducto(p) } }] : []),
    { text: 'Borrar', role: 'destructive', handler: () => { void borrar(p) } },
    { text: 'Cancelar', role: 'cancel' },
  ] })
  await hoja.present()
}
</script>

<style scoped>
.mias { min-width: 0; padding: 20px; border-radius: 28px; background: var(--lau-superficie); }
.mias header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; } .mias h2 { font-size: 1.25rem; }
.mias__cual { position: relative; display: flex; padding: 4px; border-radius: 999px; background: var(--lau-superficie-2); } .mias__cual button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 600; cursor: pointer; } .mias__cual button[aria-pressed='true'] { color: var(--lau-tinta); }
.mias ul { position: relative; margin: 0; padding: 0; list-style: none; } .mias li { display: flex; align-items: center; gap: 14px; padding: 12px 0; transition: opacity 160ms ease; } .mias li + li { border-top: 1px solid var(--lau-linea); } .mias li.ocupada { opacity: 0.6; }
.mias__foto { position: relative; display: grid; place-items: center; align-self: flex-start; flex: none; width: 84px; height: 84px; border-radius: 18px; background: var(--lau-superficie-2); overflow: hidden; } .mias__foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .mias__foto .pieza-mercado { width: 58%; }
.mias__datos { flex: 1; min-width: 0; } .mias h3 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 1rem; line-height: 1.25; overflow-wrap: anywhere; }
.mias__datos p { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; margin: 3px 0 6px; font-size: 0.9375rem; } .mias__datos p strong { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.0625rem; } .mias__datos p > span { display: inline-flex; align-items: center; gap: 4px; } .mias__datos p ion-icon { color: #e0275a; } .mias__datos .es-espera { color: var(--lau-encuesta-texto); font-weight: 650; }
.mias__stock { display: inline-flex; align-items: center; color: var(--lau-tinta-2); font-size: 0.9375rem; } .mias__stock button { display: grid; place-items: center; width: 44px; height: 44px; margin: -6px 0; padding: 0; border: 0; background: none; color: var(--lau-tinta); cursor: pointer; } .mias__stock button ion-icon { width: 18px; height: 18px; padding: 6px; border-radius: 50%; background: var(--lau-superficie-2); transition: transform var(--lau-t-toque) var(--lau-curva); } .mias__stock button:first-child { margin-left: -7px; } .mias__stock button:active ion-icon { transform: scale(0.8); } .mias__stock button:disabled { opacity: 0.4; }
.mias__stock output { min-width: 24px; color: var(--lau-tinta); font-weight: 700; font-size: 1.0625rem; text-align: center; } .mias__stock .es-cero { color: var(--lau-peligro); }
.mias__nada { margin: 8px 0 0; color: var(--lau-tinta-2); } .mias__hueco { height: 84px; margin-top: 12px; border-radius: 18px; }
.mia-leave-active { position: absolute; width: 100%; transition: transform 300ms var(--lau-desliza), opacity 200ms ease; } .mia-leave-to { transform: translateX(70px) rotate(3deg); opacity: 0; } .mia-move { transition: transform 380ms var(--lau-asiento); }
</style>
