<template>
  <!-- Bandeja para decorar: el perfil sigue a la vista y se mueve con el dedo mientras se elige qué poner -->
  <section ref="bandeja" class="bandeja" role="dialog" aria-label="Decorar tu rincón">
    <header>
      <button type="button" class="lau-boton lau-boton--texto es-salir" @click="$emit('cerrar')">Cancelar</button>
      <h2>Decorar <small role="status">{{ borrador.objetos.length }} de {{ TOPE }}</small></h2>
      <button type="button" class="lau-boton lau-boton--primario" :disabled="guardando" @click="guardar">{{ guardando ? 'Guardando…' : 'Guardar' }}</button>
    </header>
    <p v-if="error" class="lau-error" role="alert">{{ error }}</p>

    <div v-if="actual" class="bandeja__pieza">
      <label v-if="actual.tipo === 'texto'" class="bandeja__texto"><span class="solo-lector">Texto</span><input ref="campo" v-model="actual.valor" class="lau-entrada" type="text" :maxlength="TOPE_TEXTO" placeholder="Escribí algo tuyo" /></label>
      <div class="bandeja__manos" role="group" aria-label="Ajustar la pieza">
        <button v-for="b in MANOS" :key="b.id" type="button" class="lau-icono" :class="{ 'es-peligro': b.id === 'quitar' }" :aria-label="b.texto" @click="b.hacer()"><ion-icon :icon="b.icono" aria-hidden="true" /></button>
      </div>
      <template v-if="actual.tipo === 'texto'">
        <div class="bandeja__fila" role="radiogroup" aria-label="Forma"><button v-for="s in ESTILOS_TEXTO" :key="s.id" type="button" role="radio" class="lau-chip" :aria-checked="estilo.forma === s.id" @click="darEstilo({ forma: s.id })">{{ s.texto }}</button></div>
        <div class="bandeja__fila" role="radiogroup" aria-label="Color del texto"><button v-for="(c, i) in COLORES_TEXTO" :key="c" type="button" role="radio" class="punto" :aria-checked="estilo.color === i" :aria-label="`Color ${i + 1}`" :style="{ '--c': c }" @click="darEstilo({ color: i })" /></div>
      </template>
    </div>

    <template v-if="!actual || actual.tipo !== 'texto'">
      <div class="bandeja__fila es-tapas" role="radiogroup" aria-label="Color de la tapa"><button v-for="(t, id) in TAPAS" :key="id" type="button" role="radio" class="punto" :aria-checked="borrador.tapa === id" :aria-label="`Tapa: ${t.texto}`" :style="{ '--c': t.color }" @click="borrador.tapa = id" /></div>
      <div v-marca:pastilla class="bandeja__pestanas" role="tablist" aria-label="Clases de stickers" @keydown="flechas"><button v-for="p in pestanas" :id="`clase-${p.id}`" :key="p.id" type="button" role="tab" :aria-selected="clase === p.id" :tabindex="clase === p.id ? 0 : -1" aria-controls="panel-stickers" @click="abrir(p.id)">{{ p.texto }}</button></div>
      <div id="panel-stickers" role="tabpanel" :aria-labelledby="`clase-${clase}`">
        <p v-if="lleno" class="bandeja__nota">Ya tenés {{ TOPE }}. Quitá una pieza para sumar otra.</p>
        <p v-else-if="clase === 'tendencia'" class="bandeja__nota">Los que más personas tienen puestos en su perfil.</p>
        <p v-else-if="clase === 'mios' && !mios.length" class="bandeja__nota">{{ cargando ? 'Cargando tus stickers…' : 'Todavía no hiciste ninguno. Tocá «Crear» y elegí una foto.' }}</p>
        <button v-else-if="clase === 'mios'" type="button" class="lau-boton lau-boton--texto bandeja__borrar" :aria-pressed="borrando" @click="borrando = !borrando">{{ borrando ? 'Listo' : 'Borrar stickers' }}</button>
        <form v-if="clase === 'giphy'" class="bandeja__busca" role="search" @submit.prevent="buscar"><input v-model="busca" class="lau-entrada" type="search" enterkeyhint="search" maxlength="40" placeholder="Buscar en GIPHY" aria-label="Buscar stickers en GIPHY" @input="alEscribir" /><small>Con tecnología de GIPHY</small></form>
        <div ref="rejilla" class="bandeja__catalogo">
          <button type="button" class="es-texto" :disabled="lleno" @click="sumar({ tipo: 'texto', valor: '', estilo: `pastilla${borrador.objetos.length % 7}` })"><b>Aa</b>Texto</button>
          <button type="button" class="es-texto es-crear" :disabled="abriendo" @click="crear"><ion-icon :icon="cameraOutline" aria-hidden="true" />{{ abriendo ? 'Abriendo…' : 'Crear' }}</button>
          <button v-for="s in visibles" :key="s.valor" type="button" :disabled="lleno && !borrando" :class="{ 'se-borra': borrando }" :aria-label="`${borrando ? 'Borrar' : 'Agregar'} ${s.texto}`" :data-sticker="s.valor" @click="borrando ? borrar(s) : sumar({ tipo: s.tipo, valor: s.valor, ...(s.url ? { url: s.url } : {}), escala: s.url || urlSticker(s.valor) ? 1.3 : 1 })"><ObjetoRincon :o="s" /><i v-if="s.personas > 1" class="bandeja__veces" aria-hidden="true">{{ s.personas }}</i><ion-icon v-if="borrando" class="bandeja__tacho" :icon="trashOutline" aria-hidden="true" /></button>
        </div>
      </div>
    </template>
    <CrearSticker v-if="archivo" ref="taller" :archivo="archivo" :fondo="TAPAS[borrador.tapa].color" @cerrar="archivo = null" @creado="alCrear" />
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon, alertController, useBackButton } from '@ionic/vue'
import { add, cameraOutline, checkmark, copyOutline, refreshOutline, remove, trashOutline } from 'ionicons/icons'
import ObjetoRincon from './ObjetoRincon.vue'
import foro from '@/services/foroService'
import { marca as vMarca } from '@/utils/escenas'
import { elegirFoto, reducirFoto } from '@/utils/fotos'
import { saltar } from '@/utils/movimiento'
import { lluvia } from '@/utils/particulas'
import { COLORES_TEXTO, ESTILOS_TEXTO, TAPAS, TOPE, TOPE_TEXTO, idNuevo, imagenesDe, partirEstilo } from '@/utils/rincon'
import { CATEGORIAS, STICKERS, urlSticker } from '@/utils/stickers'
import { avisar } from '@/utils/useAvisos'

const CrearSticker = defineAsyncComponent(() => import('./CrearSticker.vue'))

const props = defineProps({ borrador: { type: Object, required: true } })
const elegido = defineModel('elegido', { type: String, default: null })
const emit = defineEmits(['cerrar', 'guardado', 'sumado', 'borrado'])
const bandeja = ref(null), campo = ref(null), guardando = ref(false), error = ref('')
const actual = computed(() => props.borrador.objetos.find((o) => o.id === elegido.value) ?? null)
const estilo = computed(() => partirEstilo(actual.value?.estilo))
const lleno = computed(() => props.borrador.objetos.length >= TOPE)
const darEstilo = (c) => { const e = { ...estilo.value, ...c }; actual.value.estilo = `${e.forma}${e.color}` }
const entre = (v, a, b) => +Math.min(b, Math.max(a, v)).toFixed(2)
function quitar() {
  props.borrador.objetos.splice(props.borrador.objetos.indexOf(actual.value), 1)
  elegido.value = null
}
const MANOS = [
  { id: 'menos', texto: 'Más chico', icono: remove, hacer: () => (actual.value.escala = entre(actual.value.escala - 0.15, 0.5, 2.2)) },
  { id: 'mas', texto: 'Más grande', icono: add, hacer: () => (actual.value.escala = entre(actual.value.escala + 0.15, 0.5, 2.2)) },
  { id: 'girar', texto: 'Girar', icono: refreshOutline, hacer: () => (actual.value.giro = ((actual.value.giro + 15 + 180) % 360) - 180) },
  { id: 'copiar', texto: 'Duplicar', icono: copyOutline, hacer: () => { const { id, x, y, ...igual } = actual.value; if (!lleno.value) sumar(igual) } },
  { id: 'quitar', texto: 'Quitar', icono: trashOutline, hacer: quitar },
  { id: 'listo', texto: 'Listo con esta pieza', icono: checkmark, hacer: () => (elegido.value = null) },
]
/* ---- Clases ---- las del catálogo están en la app; tendencia, GIPHY y las propias vienen de la API */
const clase = ref('lau'), rejilla = ref(null), cargando = ref(true), usados = ref([]), mios = ref([]), hayGiphy = ref(false), borrando = ref(false)
const pestanas = computed(() => [
  ...(usados.value.length ? [{ id: 'tendencia', texto: 'Tendencia' }] : []), ...(hayGiphy.value ? [{ id: 'giphy', texto: 'GIPHY' }] : []),
  ...CATEGORIAS, { id: 'mios', texto: 'Míos' },
])
const visibles = computed(() => {
  if (clase.value === 'mios') return mios.value.map((s, i) => ({ ...s, tipo: 'propio', texto: `tu sticker ${i + 1}` }))
  if (clase.value === 'giphy') return deGiphy.value.map((s) => ({ ...s, tipo: 'giphy' }))
  if (clase.value === 'tendencia') return usados.value.map((s) => ({ ...s, tipo: 'sticker', texto: STICKERS[s.valor] }))
  return Object.entries(CATEGORIAS.find((c) => c.id === clase.value).stickers).map(([valor, texto]) => ({ tipo: 'sticker', valor, texto }))
})
function abrir(id) {
  if (id === clase.value) return
  clase.value = id
  borrando.value = false
  bandeja.value.scrollTo({ top: Math.min(bandeja.value.scrollTop, 60) })
  nextTick(() => saltar(rejilla.value, { transform: 'translateY(22px) scale(0.97)', opacity: 0 }))
  if (id === 'giphy' && !deGiphy.value.length) buscar()
}
function flechas(e) {
  const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key], L = pestanas.value
  if (!paso) return
  e.preventDefault()
  abrir(L[(L.findIndex((p) => p.id === clase.value) + paso + L.length) % L.length].id)
  nextTick(() => document.getElementById(`clase-${clase.value}`)?.focus())
}
async function traer() {
  try {
    const d = await foro.stickers()
    mios.value = d.mios
    hayGiphy.value = d.giphy
    usados.value = d.mas_usados.filter((s) => STICKERS[s.valor])
  } catch { /* sin conexión el catálogo de la app sigue completo */ } finally {
    cargando.value = false
  }
}
const busca = ref(''), deGiphy = ref([])
let espera = null, pedido = null
async function buscar() {
  clearTimeout(espera)
  pedido?.abort()
  const mio = (pedido = new AbortController())
  try {
    const L = await foro.stickersGiphy(busca.value.trim(), mio.signal)
    if (mio === pedido) { deGiphy.value = L; error.value = '' }
  } catch (e) {
    if (mio === pedido && !mio.signal.aborted) error.value = e.message
  }
}
const alEscribir = () => { clearTimeout(espera); espera = setTimeout(buscar, 450) }

/* ---- Los propios ---- */
const archivo = ref(null), abriendo = ref(false), taller = ref(null)
async function crear() {
  error.value = ''
  abriendo.value = true
  try {
    const elegida = await elegirFoto()
    if (elegida) archivo.value = await reducirFoto(elegida, 1200)
  } catch (e) {
    error.value = e.message
  } finally {
    abriendo.value = false
  }
}
function alCrear(s) {
  mios.value.unshift(s)
  clase.value = 'mios'
  if (lleno.value) avisar('Sticker guardado en «Míos»')
  else sumar({ tipo: 'propio', valor: s.valor, url: s.url, escala: 1.3 })
}
async function borrar(s) {
  const alerta = await alertController.create({ header: '¿Borrar este sticker?', message: 'También se quita de tu perfil. No se puede deshacer.', buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Borrar', role: 'destructive' }] })
  await alerta.present()
  if ((await alerta.onDidDismiss()).role !== 'destructive') return
  try {
    await foro.borrarSticker(s.valor)
    mios.value = mios.value.filter((m) => m.valor !== s.valor)
    if (!mios.value.length) borrando.value = false
    emit('borrado', s.valor)
  } catch (e) {
    error.value = e.message
  }
}
watch(lleno, (si) => si && (borrando.value = false))

function sumar(pieza) {
  const lados = props.borrador.objetos.length
  const o = { id: idNuevo(), x: lados % 2 ? 80 - (lados % 3) * 5 : 20 + (lados % 3) * 5, y: 34 + (lados % 4) * 14, giro: (lados % 2 ? 1 : -1) * (6 + (lados % 3) * 4), escala: 1, ...pieza }
  props.borrador.objetos.push(o)
  emit('sumado', o.id)
  if (o.tipo === 'texto') { elegido.value = o.id; nextTick(() => campo.value?.focus({ preventScroll: true })) }
}
async function guardar() {
  error.value = ''
  guardando.value = true
  try {
    const objetos = props.borrador.objetos.filter((o) => o.tipo !== 'texto' || o.valor.trim()).map(({ estilo: e, url, ...o }) => ({ ...o, valor: o.valor.trim(), ...(o.tipo === 'texto' ? { estilo: e } : {}) }))
    const persona = await foro.guardarRincon({ tapa: props.borrador.tapa, objetos })
    lluvia({ stickers: imagenesDe(props.borrador.objetos), cantidad: 22 })
    emit('guardado', persona)
    emit('cerrar')
  } catch (e) {
    error.value = e.message
  } finally {
    guardando.value = false
  }
}
// «Atrás» suelta la pieza elegida y después cierra la bandeja; nunca saca de la pantalla con el rincón a medias
useBackButton(120, () => (archivo.value ? taller.value?.cerrar() : elegido.value ? (elegido.value = null) : emit('cerrar')))
onMounted(() => { traer(); saltar(bandeja.value, { transform: 'translateY(100%)', opacity: 1 }, { con: 'suave' }) })
onBeforeUnmount(() => { clearTimeout(espera); pedido?.abort() })
</script>

<style scoped>
.bandeja { position: absolute; z-index: 40; inset: auto 0 0; display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; align-content: start; gap: 10px; height: min(52%, 430px); padding: 8px 12px calc(12px + env(safe-area-inset-bottom)); overflow-y: auto; border-radius: 30px 30px 0 0; background: var(--lau-superficie); box-shadow: 0 -16px 44px -12px rgba(11, 6, 28, 0.42); overscroll-behavior: contain; }
header { display: flex; align-items: center; justify-content: space-between; gap: 8px; position: sticky; top: -8px; z-index: 2; margin: 0 -12px; padding: 6px 12px; background: var(--lau-superficie); }
header h2 { display: grid; justify-items: center; font-size: 1.125rem; line-height: 1.1; }
header small { color: var(--lau-tinta-2); font-family: var(--lau-texto); font-weight: 500; font-size: 0.8125rem; }
.es-salir { color: var(--lau-tinta-2); }
.bandeja__fila { display: flex; gap: 8px; margin: 0 -12px; padding: 4px 12px; overflow-x: auto; scrollbar-width: none; }
.es-tapas { justify-content: center; }
.punto { flex: none; width: 44px; height: 44px; padding: 0; border: 4px solid var(--lau-superficie); border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px var(--lau-linea); cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); }
.punto:active { transform: scale(0.88); }
.punto[aria-checked='true'] { box-shadow: 0 0 0 3px var(--lau-accion); }
.bandeja__pestanas { display: flex; gap: 2px; position: sticky; top: 46px; z-index: 2; margin: 0 -12px; padding: 4px 12px 6px; overflow-x: auto; scrollbar-width: none; background: var(--lau-superficie); }
.bandeja__pestanas::-webkit-scrollbar { display: none; }
.bandeja__pestanas button { flex: none; min-height: 44px; padding: 0 15px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 650; font-size: 0.9375rem; white-space: nowrap; cursor: pointer; transition: color 200ms ease; }
.bandeja__pestanas button[aria-selected='true'] { color: var(--lau-papel); }
.bandeja__nota { margin: 0 0 10px; text-align: center; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.bandeja__borrar { display: block; margin: -4px auto 6px; }
.bandeja__busca { display: grid; gap: 4px; margin-bottom: 10px; } .bandeja__busca small { justify-self: end; color: var(--lau-tinta-2); }
.bandeja__catalogo { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 6px; }
.bandeja__catalogo button { position: relative; display: grid; place-items: center; min-height: 78px; padding: 4px; border: 0; border-radius: 20px; background: var(--lau-superficie-2); color: var(--lau-tinta); font-size: 0.8125rem; font-weight: 650; cursor: pointer; transition: transform 260ms var(--lau-asiento); }
.bandeja__catalogo button:active { transform: scale(0.86) rotate(-5deg); }
.bandeja__catalogo button:disabled { opacity: 0.45; cursor: not-allowed; }
.es-crear ion-icon { font-size: 1.75rem; }
.bandeja__veces { position: absolute; right: 5px; top: 5px; min-width: 22px; padding: 1px 6px; border-radius: 999px; background: var(--lau-tinta); color: var(--lau-papel); font-style: normal; font-size: 0.75rem; line-height: 1.5; }
.bandeja__tacho { position: absolute; right: 4px; top: 4px; padding: 5px; border-radius: 50%; background: var(--lau-peligro); color: #fff; font-size: 0.9375rem; }
.se-borra .pegatina { opacity: 0.7; }
.es-texto b { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.75rem; line-height: 1; }
.bandeja__pieza { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.bandeja__manos { display: flex; justify-content: center; gap: 6px; }
.bandeja__manos .lau-icono { background: var(--lau-superficie-2); color: var(--lau-tinta); }
.bandeja__manos .es-peligro { color: var(--lau-peligro); }
.lau-chip[aria-checked='true'] { flex: none; }
@media (hover: hover) { .bandeja__catalogo button:not(:disabled):hover { transform: translateY(-4px) rotate(3deg); } }
@media (min-width: 768px) { .bandeja { inset: auto 0 0; max-width: 760px; height: min(46%, 400px); margin: 0 auto; padding-inline: 24px; } header { margin-inline: -24px; padding-inline: 24px; } }
</style>
