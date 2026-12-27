<template>
  <ion-page>
    <CabeceraPagina titulo="Descubrir" sin-linea>
      <div class="buscador">
        <div class="buscador__campo"><ion-icon :icon="searchOutline" aria-hidden="true" /><input ref="campo" v-model="q" class="lau-entrada" type="search" :placeholder="pestana === 'personas' ? 'Nombre, usuario, carrera…' : 'Materia, tema o autor'" :aria-label="pestana === 'personas' ? 'Buscar personas' : 'Buscar publicaciones'" enterkeyhint="search" @keydown.enter="$event.target.blur()" /></div>
        <div class="buscador__pestanas"><div v-marca role="tablist" aria-label="Qué buscar" @keydown="flechas"><button v-for="t in pestanas" :id="`desc-${t.id}`" :key="t.id" type="button" role="tab" :aria-selected="pestana === t.id" :tabindex="pestana === t.id ? 0 : -1" aria-controls="panel-descubrir" @click="pestana = t.id">{{ t.texto }}</button></div>
          <button type="button" class="buscador__filtros" :aria-expanded="conFiltros" aria-controls="filtros-descubrir" @click="conFiltros = !conFiltros"><ion-icon :icon="optionsOutline" aria-hidden="true" />Filtros<span v-if="activos" class="lau-contador">{{ activos }}</span></button></div>
        <div v-if="conFiltros" id="filtros-descubrir" class="buscador__estudios">
          <label><span class="solo-lector">Universidad</span><select v-model="universidad" class="lau-entrada"><option :value="null">Todas las universidades</option><option v-for="u in universidades" :key="u.id" :value="u.id">{{ u.nombre }}</option></select></label>
          <label><span class="solo-lector">Carrera</span><select v-model="carrera" class="lau-entrada"><option :value="null">Todas las carreras</option><option v-for="c in carreras" :key="c.id" :value="c.id">{{ c.nombre }}</option></select></label>
          <button v-if="activos" type="button" class="lau-boton lau-boton--texto" @click="universidad = carrera = null">Quitar filtros</button>
        </div>
      </div>
    </CabeceraPagina>

    <ion-content ref="contenido">
      <div class="lau-grilla descubrir">
        <div id="panel-descubrir" role="tabpanel" :aria-labelledby="`desc-${pestana}`" :aria-busy="['cargando', 'actualizando'].includes(b.estado)">
          <p class="solo-lector" role="status">{{ anuncio }}</p>
          <section v-if="primeraVisita && recientes.length" class="descubrir__recientes"><h2 class="lau-seccion">Búsquedas recientes</h2><button type="button" class="lau-boton lau-boton--texto" @click="borrarRecientes()">Borrar</button>
            <ul><li v-for="r in recientes" :key="r"><button type="button" @click="q = r"><ion-icon :icon="timeOutline" aria-hidden="true" />{{ r }}</button><button type="button" class="lau-icono" :aria-label="`Quitar ${r} de recientes`" @click="borrarRecientes(r)"><ion-icon :icon="close" aria-hidden="true" /></button></li></ul></section>
          <section v-if="primeraVisita && materias.length && pestana === 'publicaciones'" class="descubrir__materias"><h2 class="lau-seccion">Buscá por materia</h2><div><button v-for="m in materias" :key="m.nombre" type="button" class="lau-chip" @click="q = m.nombre">{{ m.nombre }}</button></div></section>
          <h2 v-if="pestana === 'personas' && primeraVisita && b.items.length" class="lau-seccion descubrir__rotulo">{{ deMiCampus ? 'De tu campus' : 'Personas en LaU' }}</h2>

          <div v-if="b.estado === 'cargando'" class="descubrir__pliego"><EsqueletoHilo v-for="i in 3" :key="i" /></div>
          <EstadoVacio v-else-if="b.estado === 'error'" :titulo="b.error.sinConexion ? 'Sin conexión' : 'No pudimos buscar'" :texto="b.error.message" accion="Reintentar" pieza="lapiz" @accion="busqueda.reintentar()" />
          <EstadoVacio v-else-if="b.estado === 'inicial'" titulo="¿Qué estás buscando?" texto="Escribí una materia, un tema o el nombre de quien publicó." pieza="libreta" />
          <EstadoVacio v-else-if="!b.items.length" :titulo="q.trim() ? `Nada con «${q.trim()}»` : 'Sin resultados con esos filtros'" :texto="pestana === 'personas' ? 'Probá con menos letras o quitá los filtros.' : 'Probá con otra palabra, o preguntalo vos.'" :accion="activos ? 'Quitar filtros' : pestana === 'publicaciones' ? 'Preguntar en el foro' : ''" pieza="carne" @accion="activos ? (universidad = carrera = null) : abrirEditor('texto')" />
          <template v-else>
            <ul v-if="pestana === 'personas'" class="descubrir__pliego personas">
              <li v-for="p in b.items" :key="p.id" v-asoma><router-link :to="rutaPerfil(p)" @click="recordarAvatar($event.currentTarget, p.username)"><Retrato :user="p" :lado="52" /><span class="personas__datos"><strong>{{ p.name }}</strong><small>@{{ p.username }}</small><small v-if="p.carrera || p.universidad">{{ [p.carrera?.nombre, p.universidad?.siglas || p.universidad?.nombre].filter(Boolean).join(' · ') }}</small></span></router-link>
                <FollowButton v-if="p.id !== sesion.user?.id" :user-id="p.id" :initial-follow-status="Boolean(p.is_following)" :followers-count="p.followers_count" :nombre="p.name" @update="(d) => (p.is_following = d.isFollowing)" /></li>
            </ul>
            <div v-else class="descubrir__pliego"><HiloItem v-for="p in b.items" :key="p.id" v-asoma :post="p" /></div>
            <p v-if="b.error" class="lau-error" role="alert">{{ b.error.message }}</p>
            <button v-if="b.hayMas" type="button" class="lau-boton lau-boton--texto descubrir__mas" :disabled="b.cargandoMas" @click="busqueda.mas()">{{ b.cargandoMas ? 'Cargando…' : 'Ver más' }}</button>
          </template>
          <ion-infinite-scroll :disabled="!b.hayMas || Boolean(b.error)" threshold="500px" @ion-infinite="async (e) => { await busqueda.mas(); e.target.complete() }"><ion-infinite-scroll-content loading-spinner="none" /></ion-infinite-scroll>
        </div>
        <ContextoForo class="lau-contexto" @materia="(m) => { pestana = 'publicaciones'; q = m }" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonPage } from '@ionic/vue'
import { close, optionsOutline, searchOutline, timeOutline } from 'ionicons/icons'
import FollowButton from '@/components/FollowButton.vue'
import CabeceraPagina from '@/components/lau/CabeceraPagina.vue'
import ContextoForo from '@/components/lau/ContextoForo.vue'
import EsqueletoHilo from '@/components/lau/EsqueletoHilo.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import HiloItem from '@/components/lau/HiloItem.vue'
import Retrato from '@/components/lau/Retrato.vue'
import foro, { ErrorLaU } from '@/services/foroService'
import postsService from '@/services/postsService'
import { UniversidadService } from '@/services/universidad'
import { plural } from '@/utils/formato'
import { recordarAvatar } from '@/utils/movimiento'
import { rutaPerfil } from '@/utils/usuario'
import { crearBusqueda } from '@/utils/useBusqueda'
import { alCambiarContenido } from '@/utils/useUtilidad'
import { useEditor } from '@/utils/useEditor'
import { useFeed } from '@/utils/useFeed'
import { useSesion } from '@/utils/useSesion'

const route = useRoute()
const router = useRouter()
const sesion = useSesion()
const { abrirEditor } = useEditor()
const { estado: feed, cargarContexto } = useFeed()
const numero = (v) => Number(v) || null

// La búsqueda vive en la URL: se puede compartir, y "atrás" la conserva
const q = ref(String(route.query.q ?? ''))
const pestana = ref(route.query.ver === 'publicaciones' ? 'publicaciones' : 'personas')
const universidad = ref(numero(route.query.universidad))
const carrera = ref(numero(route.query.carrera))
const pestanas = [{ id: 'personas', texto: 'Personas' }, { id: 'publicaciones', texto: 'Publicaciones' }]
const conFiltros = ref(Boolean(universidad.value || carrera.value))
const activos = computed(() => Number(Boolean(universidad.value)) + Number(Boolean(carrera.value)))
const primeraVisita = computed(() => !q.value.trim() && !activos.value)
const materias = computed(() => (feed.contexto?.materias ?? []).slice(0, 10))
const deMiCampus = ref(false)
const universidades = ref([])
const carreras = ref([])
const contenido = ref(null)

async function buscarPersonas({ texto }, pagina, signal) {
  const mia = primeraVisita.value ? sesion.user?.universidad_id : null
  const pedir = (u) => foro.personas({ search: texto, universidad_id: universidad.value ?? u, carrera_id: carrera.value, page: pagina }, signal)
  let r = await pedir(mia)
  if (pagina === 1) deMiCampus.value = Boolean(mia) && r.data.length > 1
  if (mia && !deMiCampus.value) r = await pedir(null)
  return { data: r.data.filter((p) => !primeraVisita.value || p.id !== sesion.user?.id), hayMas: r.current_page < r.last_page }
}
async function buscarPublicaciones({ texto }, pagina) {
  const r = await postsService.searchPosts(texto, { universidad_id: universidad.value, carrera_id: carrera.value }, pagina)
  if (!r.success) throw new ErrorLaU(r.error || 'No pudimos buscar publicaciones.')
  return { data: r.data, hayMas: Boolean(r.pagination?.hasMorePages) }
}
const busquedas = { personas: crearBusqueda(buscarPersonas), publicaciones: crearBusqueda(buscarPublicaciones) }
const busqueda = computed(() => busquedas[pestana.value])
const b = computed(() => busqueda.value.b)
const anuncio = computed(() => (b.value.estado === 'listo' && !primeraVisita.value ? plural(b.value.items.length, 'resultado', 'resultados') + (b.value.hayMas ? ' y hay más' : '') : ''))

const criterio = () => JSON.stringify([q.value.trim(), universidad.value, carrera.value])
const hecho = { personas: null, publicaciones: null }
function buscar(ya = false) {
  hecho[pestana.value] = criterio()
  if (pestana.value === 'publicaciones' && primeraVisita.value) return busqueda.value.limpiar()
  busqueda.value.pedir({ texto: q.value.trim() }, { ya })
}
watch([q, universidad, carrera], () => {
  buscar()
  contenido.value?.$el.scrollToTop(0)
})
watch(pestana, () => hecho[pestana.value] !== criterio() && buscar(true))
watch([q, pestana, universidad, carrera], () => {
  if (route.path !== '/tabs/users') return
  router.replace({ query: { ...(q.value.trim() ? { q: q.value.trim() } : {}), ...(pestana.value === 'publicaciones' ? { ver: 'publicaciones' } : {}), ...(universidad.value ? { universidad: universidad.value } : {}), ...(carrera.value ? { carrera: carrera.value } : {}) } })
})
watch(universidad, async (id, antes) => {
  if (antes !== undefined) carrera.value = null
  carreras.value = await (id ? UniversidadService.getCarreras(id) : UniversidadService.getAllCarreras()).then((r) => r.data ?? r).catch(() => [])
})
watch(conFiltros, async (si) => {
  if (!si || universidades.value.length) return
  universidades.value = await UniversidadService.getUniversidades().then((r) => r.data ?? r).catch(() => [])
  if (!carreras.value.length) carreras.value = await (universidad.value ? UniversidadService.getCarreras(universidad.value) : UniversidadService.getAllCarreras()).then((r) => r.data ?? r).catch(() => [])
}, { immediate: true })
function flechas(e) {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key) || e.target.getAttribute('role') !== 'tab') return
  pestana.value = pestana.value === 'personas' ? 'publicaciones' : 'personas'
  document.getElementById(`desc-${pestana.value}`)?.focus()
}

// Solo se guarda lo que dio resultados, por cuenta y en este dispositivo
const claveRecientes = `recent_searches_${sesion.user?.id ?? 'guest'}`
const leerRecientes = () => { try { return [].concat(JSON.parse(localStorage.getItem(claveRecientes) ?? '[]')).filter((x) => typeof x === 'string').slice(0, 6) } catch { return [] } }
const recientes = ref(leerRecientes())
const guardarRecientes = (lista) => { recientes.value = lista; localStorage.setItem(claveRecientes, JSON.stringify(lista)) }
const borrarRecientes = (r) => guardarRecientes(r ? recientes.value.filter((x) => x !== r) : [])
let relojReciente = null
watch(() => [b.value.estado, b.value.items.length, q.value], () => {
  clearTimeout(relojReciente)
  const texto = q.value.trim()
  if (texto.length < 3 || b.value.estado !== 'listo' || !b.value.items.length) return
  relojReciente = setTimeout(() => guardarRecientes([texto, ...recientes.value.filter((x) => x.toLowerCase() !== texto.toLowerCase())].slice(0, 6)), 1200)
})

const soltar = alCambiarContenido(({ clase, id, cambios }) => clase === 'hilo' && busquedas.publicaciones.b.items.forEach((p) => p.id === id && Object.assign(p, cambios)))
const alSubir = ({ detail }) => detail === 'descubrir' && contenido.value?.$el.scrollToTop(250)
onMounted(() => {
  buscar(true)
  if (!feed.contexto) cargarContexto()
  window.addEventListener('lau-subir', alSubir)
})
onBeforeUnmount(() => {
  clearTimeout(relojReciente)
  soltar()
  window.removeEventListener('lau-subir', alSubir)
})
</script>

<style scoped>
.buscador { padding: 0 16px; border-bottom: 1px solid var(--lau-linea); }
.buscador__campo { position: relative; }
.buscador__campo ion-icon { position: absolute; left: 16px; top: 14px; font-size: 1.25rem; color: var(--lau-tinta-3); pointer-events: none; }
.buscador__campo input { padding-left: 46px; border-radius: 999px; }
.buscador__pestanas { display: flex; align-items: center; gap: 4px; margin: 4px -8px 0; }
.buscador__pestanas button { position: relative; min-height: 48px; padding: 0 10px; border: 0; background: none; color: var(--lau-tinta-2); font-weight: 650; cursor: pointer; }
.buscador__pestanas [aria-selected='true'] { color: var(--lau-tinta); }
.buscador__filtros { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.buscador__filtros ion-icon { font-size: 1.25rem; }
.buscador__estudios { display: grid; gap: 8px; padding: 8px 0 12px; }
.descubrir__pliego { margin: 0; padding: 0; background: var(--lau-superficie); border-bottom: 1px solid var(--lau-linea); list-style: none; }
.descubrir__rotulo { padding: 16px 16px 8px; }
.descubrir__recientes { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; padding: 12px 8px 0 16px; }
.descubrir__recientes ul { flex-basis: 100%; margin: 0; padding: 0; list-style: none; }
.descubrir__recientes li { display: flex; align-items: center; }
.descubrir__recientes li button:first-child { display: flex; align-items: center; gap: 12px; flex: 1; min-height: 44px; padding: 0; border: 0; background: none; color: var(--lau-tinta); text-align: left; cursor: pointer; }
.descubrir__recientes ion-icon { color: var(--lau-tinta-3); font-size: 1.25rem; }
.descubrir__materias { padding: 20px 16px 0; }
.descubrir__materias div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.descubrir__mas { display: flex; margin: 10px auto; }
.personas li { display: flex; align-items: center; gap: 10px; padding: 10px 16px; }
.personas li + li { border-top: 1px solid var(--lau-linea); }
.personas a { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; min-height: 60px; color: var(--lau-tinta); text-decoration: none; line-height: 1.35; }
.personas__datos { display: grid; min-width: 0; }
.personas__datos > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.personas__datos small { font-size: 0.9375rem; color: var(--lau-tinta-2); }
.personas .lau-boton { flex: none; padding-inline: 14px; font-size: 0.9375rem; }
@media (min-width: 768px) {
  .buscador { padding: 0 24px; max-width: 768px; }
  .buscador__estudios { grid-template-columns: 1fr 1fr auto; }
  .descubrir__pliego { border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); }
  .personas li { padding: 12px 20px; }
  .descubrir__rotulo { padding: 0 0 12px; }
  .descubrir__materias { padding: 0; }
  .descubrir__recientes { padding: 0 0 16px; }
}
@media (hover: hover) { .personas a:hover strong { text-decoration: underline; text-underline-offset: 3px; } }
</style>
