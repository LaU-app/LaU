<template>
  <ion-page class="vista-inicio">
    <AppHeader />
    <ion-content ref="contenido" :scroll-events="true" @ion-scroll="desplazado = $event.detail.scrollTop > 400">
      <ion-refresher slot="fixed" @ion-refresh="refrescar"><ion-refresher-content pulling-text="Soltá para actualizar" refreshing-spinner="crescent" /></ion-refresher>
      <div v-if="lista.nuevos" slot="fixed" class="nuevos"><button type="button" class="lau-boton lau-boton--primario" @click="traerNuevos"><ion-icon :icon="arrowUp" aria-hidden="true" />{{ plural(lista.nuevos, 'hilo nuevo', 'hilos nuevos') }}</button></div>

      <div class="lau-grilla">
        <PortadaInicio v-if="slides.length" :slides="slides" @abrir="recordar" @leer="anuncio = $event" />
        <div v-else-if="esperando" class="portada-espera" aria-hidden="true"><span class="lau-esqueleto" /><span class="lau-esqueleto" /></div>
        <div class="inicio">
          <h1 class="solo-lector" tabindex="-1">Inicio</h1>
          <CreatePostCard v-if="sesion.autenticado" @post-created="asentar" />
          <section v-else class="visita" aria-label="Estás leyendo como visitante">
            <p><strong>Estás leyendo como visitante.</strong> Entrá para preguntar, responder y guardar lo que te sirva.</p>
            <div><router-link class="lau-boton lau-boton--primario" to="/register">Crear cuenta</router-link><router-link class="lau-boton lau-boton--texto" to="/login">Entrar</router-link></div>
          </section>

          <div v-marca:blanca class="vistas" role="group" aria-label="Qué ver en Inicio">
            <button v-for="v in vistas" :key="v.id" type="button" class="lau-chip" :aria-pressed="v.id === actual" @click="cambiar(v)">{{ v.texto }}</button>
          </div>

          <p v-if="nota" class="nota">{{ nota }} <router-link v-if="lista.meta?.razon === 'sin_historial'" to="/tabs/perfil/me?editar=intereses">Elegir intereses</router-link></p>

          <div v-if="(lista.estado === 'cargando' || esperando) && !soloEncuestas" class="pliego" aria-busy="true"><p class="solo-lector" role="status">Cargando hilos</p><EsqueletoHilo v-for="i in 4" :key="i" /></div>

          <EstadoVacio v-else-if="lista.estado === 'error' && !soloEncuestas" :titulo="lista.error?.sinConexion ? 'Sin conexión' : 'No cargó el foro'" :texto="lista.error?.message" accion="Reintentar" pieza="lapiz" @accion="cargar()" />

          <EstadoVacio v-else-if="!vista.length" :titulo="vacio.titulo" :texto="vacio.texto" :accion="sesion.autenticado ? 'Preguntar algo' : ''" pieza="libreta" @accion="abrirEditor('texto')" />

          <div v-else ref="pliego" class="pliego" :aria-busy="lista.estado === 'refrescando'">
            <template v-for="el in vista" :key="el.clave">
              <PollCard v-if="el.encuesta" v-asoma :poll="el.encuesta" @vote="votar" @delete="borrarEncuesta" />
              <HiloItem v-else v-asoma :post="el.hilo" @abrir="recordar"><template #conversacion><VocesHilo v-if="el.hilo.respuesta_destacada" :post="el.hilo" :voces="[el.hilo.respuesta_destacada]" @abrir="recordar" /></template></HiloItem>
            </template>
          </div>

          <template v-if="!soloEncuestas && lista.estado !== 'cargando'">
            <p v-if="lista.error && elementos.length" class="lau-error pie" role="alert">{{ lista.error.message }} <button type="button" class="lau-boton lau-boton--texto" @click="cargarMas">Reintentar</button></p>
            <p v-else-if="lista.meta?.vencido" class="pie">Este orden ya cambió. <button type="button" class="lau-boton lau-boton--texto" @click="traerNuevos">Actualizar</button></p>
            <button v-else-if="lista.siguiente" type="button" class="lau-boton lau-boton--texto pie" :disabled="lista.cargandoMas" @click="cargarMas">{{ lista.cargandoMas ? 'Cargando…' : 'Ver más hilos' }}</button>
            <p v-else-if="elementos.length > 5" class="pie">Llegaste al final.</p>
          </template>
          <ion-infinite-scroll :disabled="!lista.siguiente || soloEncuestas || Boolean(lista.error)" threshold="600px" @ion-infinite="alFinal"><ion-infinite-scroll-content loading-spinner="none" /></ion-infinite-scroll>
        </div>
        <ContextoForo class="lau-contexto" @materia="(m) => cambiar({ id: `m:${m}`, materia: m })" />
      </div>
    </ion-content>

    <CustomBanner v-if="anuncio" :is-open="Boolean(anuncio)" :banner="{ id: anuncio.id, title: anuncio.titulo, content: anuncio.contenido, type: anuncio.tipo, image_url: anuncio.imagen_url }" @confirm="anuncio = null" @cancel="anuncio = null" />
  </ion-page>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonPage, IonRefresher, IonRefresherContent, alertController, onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue'
import { arrowUp } from 'ionicons/icons'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import AppHeader from '@/components/AppHeader.vue'
import CreatePostCard from '@/components/CreatePostCard.vue'
import CustomBanner from '@/components/CustomBanner.vue'
import PollCard from '@/components/PollCard.vue'
import ContextoForo from '@/components/lau/ContextoForo.vue'
import EsqueletoHilo from '@/components/lau/EsqueletoHilo.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import HiloItem from '@/components/lau/HiloItem.vue'
import PortadaInicio from '@/components/lau/PortadaInicio.vue'
import VocesHilo from '@/components/lau/VocesHilo.vue'
import apiService from '@/services/api'
import pollsService from '@/services/pollsService'
import { pushNotificationsService } from '@/services/pushNotificationsService'
import { plural } from '@/utils/formato'
import { asentarHilo, entrarDesde } from '@/utils/movimiento'
import { avisar } from '@/utils/useAvisos'
import { useEditor } from '@/utils/useEditor'
import { useFeed } from '@/utils/useFeed'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'
import { usePortada } from '@/utils/usePortada'
import '@/theme/inicio.css'

const router = useRouter()
const sesion = useSesion()
const { cabeContexto } = useTamano()
const { abrirEditor } = useEditor()
const { estado, lista, cargar, cargarMas, revisarNovedades, elegir, cargarContexto } = useFeed()
const contenido = ref(null)
const desplazado = ref(false)
const encuestas = ref([])
const soloEncuestas = ref(false)

const vistas = computed(() => [
  ...(sesion.autenticado ? [{ id: 'para_vos', texto: 'Para vos', vista: 'para_vos' }] : []),
  { id: 'recientes', texto: 'Recientes', vista: 'recientes' },
  { id: 'preguntas', texto: 'Preguntas', filtro: 'preguntas' },
  { id: 'sin_respuesta', texto: 'Sin respuesta', filtro: 'sin_respuesta' },
  { id: 'recursos', texto: 'Recursos', filtro: 'recursos' },
  ...(sesion.autenticado ? [{ id: 'siguiendo', texto: 'Siguiendo', filtro: 'siguiendo' }] : []),
  ...(encuestas.value.length ? [{ id: 'encuestas', texto: 'Encuestas' }] : []),
  // En escritorio las materias ya están en la columna de contexto
  ...(estado.contexto?.materias ?? []).slice(0, 8).filter((m) => !cabeContexto.value || m.nombre === estado.materia).map((m) => ({ id: `m:${m.nombre}`, texto: m.nombre, materia: m.nombre })),
])
const actual = computed(() => (soloEncuestas.value ? 'encuestas' : estado.materia ? `m:${estado.materia}` : estado.filtro || estado.vista))
const nota = computed(() => (soloEncuestas.value || estado.vista !== 'para_vos' || estado.filtro || estado.materia ? '' : {
  sin_historial: 'Todavía no sabemos qué te interesa, así que ves lo más reciente. Marcá «Me sirve» en lo que te ayude.',
  respaldo: 'No pudimos ordenar tu feed ahora. Ves lo más reciente.',
}[lista.value.meta?.razon] ?? ''))
const vacio = computed(() => ({
  sin_respuesta: { titulo: 'Todas las preguntas tienen respuesta', texto: 'Buen momento para hacer la tuya.' },
  siguiendo: { titulo: 'Aún no hay nada de quienes seguís', texto: 'Seguí a personas de tu carrera en Descubrir.' },
}[estado.filtro] ?? { titulo: 'Todavía no hay hilos aquí', texto: 'La primera pregunta puede ser tuya.' }))

/* Las encuestas abiertas se intercalan: por fecha en Recientes y en el cuarto lugar de Para vos */
const elementos = computed(() => {
  if (soloEncuestas.value) return encuestas.value.map((e) => ({ clave: `e${e.id}`, encuesta: e }))
  const hilos = lista.value.hilos.map((h) => ({ clave: `h${h.id}`, hilo: h, fecha: h.created_at }))
  if (estado.filtro || estado.materia) return hilos
  const abiertas = encuestas.value.filter((e) => !e.is_closed)
  if (lista.value.meta?.estrategia === 'para_vos') {
    const pendiente = abiertas.find((e) => !e.user_has_voted || recienVotadas.has(e.id))
    return pendiente && hilos.length >= 3 ? [...hilos.slice(0, 3), { clave: `e${pendiente.id}`, encuesta: pendiente }, ...hilos.slice(3)] : hilos
  }
  const ultima = hilos.at(-1)?.fecha
  const dentro = abiertas.filter((e) => !lista.value.siguiente || e.created_at >= ultima).map((e) => ({ clave: `e${e.id}`, encuesta: e, fecha: e.created_at }))
  return [...hilos, ...dentro].sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0))
})
const recienVotadas = new Set()
const { slides, esperando, vista, refrescarPortada } = usePortada({ lista, estado, elementos, soloEncuestas })
const anuncio = ref(null) // el anuncio que se abrió para leer completo

const irArriba = () => contenido.value?.$el.scrollToTop(250)

/* Publicar no mueve a nadie de donde está leyendo: si el hilo quedó a la vista se asienta; si no, se ofrece ir a verlo */
const pliego = ref(null)
async function asentar(hilo) {
  await nextTick()
  if (!desplazado.value) asentarHilo(pliego.value?.querySelector(`[data-hilo="${hilo?.id}"]`))
}
/* Al cambiar de filtro la lista entra desde el lado del que se tocó, una sola vez y ya con contenido */
let sentido = 0
watch(() => [actual.value, lista.value.estado, elementos.value.length > 0], async () => {
  if (!sentido || (lista.value.estado === 'cargando' && !soloEncuestas.value)) return
  await nextTick()
  entrarDesde(pliego.value, sentido, { distancia: 20 })
  sentido = 0
})

async function cambiar(v) {
  const orden = vistas.value.map((x) => x.id)
  if (v.id !== actual.value) sentido = orden.indexOf(v.id) >= orden.indexOf(actual.value) ? 1 : -1
  soloEncuestas.value = v.id === 'encuestas'
  if (!soloEncuestas.value) elegir({ vista: v.vista, filtro: v.filtro ?? null, materia: v.materia ?? null })
  if (desplazado.value) contenido.value?.$el.scrollToTop(0)
}
async function traerNuevos() {
  await cargar({ silencioso: true })
  irArriba()
}
async function refrescar(e) {
  await Promise.all([cargar({ silencioso: true }), refrescarPortada(), cargarEncuestas(), cargarContexto()])
  e.target.complete()
}
async function alFinal(e) {
  await cargarMas()
  e.target.complete()
}

async function cargarEncuestas() {
  const r = await pollsService.getPolls(1)
  if (r.success) encuestas.value = r.data
}
async function votar({ pollId, optionId, listo }) {
  const r = await pollsService.voteOnPoll(pollId, optionId)
  listo?.()
  const poll = encuestas.value.find((p) => p.id === pollId)
  if (r.success && poll) {
    recienVotadas.add(pollId)
    Object.assign(poll, { options: r.data.options, user_has_voted: true })
  } else avisar(r.error || 'No pudimos registrar tu voto.', { error: true })
}
async function borrarEncuesta(id) {
  const r = await pollsService.deletePoll(id)
  if (r.success) encuestas.value = encuestas.value.filter((p) => p.id !== id)
  avisar(r.success ? 'Encuesta borrada' : r.error || 'No pudimos borrarla.', { error: !r.success })
}
const alCrearEncuesta = (e) => (encuestas.value = [e.detail, ...encuestas.value.filter((p) => p.id !== e.detail.id)])

/* Al volver de un hilo: misma posición (la página sigue viva) y foco en el hilo que se abrió */
let ultimoHilo = null
const recordar = (post) => (ultimoHilo = post.id)
onIonViewDidEnter(() => {
  if (ultimoHilo) contenido.value?.$el.querySelector(`[data-hilo="${ultimoHilo}"] .hilo__cuerpo`)?.focus({ preventScroll: true })
  ultimoHilo = null
  latir()
  reloj ??= setInterval(latir, 45000)
})
onIonViewWillLeave(() => {
  clearInterval(reloj)
  reloj = null
})
let reloj = null
/** La portada cambia sola si la conversación se movió a otro lado; el feed solo avisa */
function latir() {
  if (document.hidden) return
  revisarNovedades()
  refrescarPortada()
}

function alSubir({ detail }) {
  if (detail === 'inicio') desplazado.value ? irArriba() : traerNuevos()
  else if (detail?.publicado) asentar(detail.publicado)
}

/* ---- Permisos y versión nueva (solo en el teléfono) ---- */
async function ofrecerNotificaciones() {
  if (!pushNotificationsService.isAvailable() || localStorage.getItem('has_asked_notifications')) return
  localStorage.setItem('has_asked_notifications', 'true')
  const alerta = await alertController.create({
    header: '¿Te avisamos cuando respondan?', message: 'Recibí un aviso si contestan tu pregunta o te escriben. Podés cambiarlo en Ajustes.',
    buttons: [{ text: 'Ahora no', role: 'cancel' }, { text: 'Avisarme', handler: () => { pushNotificationsService.initialize(true).then(() => localStorage.setItem('lau_push_enabled', 'true')).catch(() => {}) } }],
  })
  await alerta.present()
}
async function buscarActualizacion() {
  if (!Capacitor.isNativePlatform()) return
  try {
    const { version } = await CapacitorApp.getInfo()
    const { data } = await apiService.checkAppUpdate(version)
    if (data.update_available && localStorage.getItem('last_ota_version') !== data.version) {
      const nueva = await CapacitorUpdater.download({ url: data.zip_url, version: data.version })
      localStorage.setItem('pending_update_id', nueva.id)
      localStorage.setItem('last_ota_version', data.version)
    }
  } catch (error) {
    console.error('Error al buscar actualizaciones:', error)
  }
}

function empezar() {
  if (!sesion.autenticado) elegir({ vista: 'recientes' })
  else if (lista.value.estado === 'inicial') cargar()
  cargarContexto()
  cargarEncuestas()
}
onMounted(() => {
  empezar()
  if (sesion.autenticado) {
    setTimeout(ofrecerNotificaciones, 8000)
  }
  buscarActualizacion()
  window.addEventListener('lau-subir', alSubir)
  window.addEventListener('lau-cuenta', empezar)
  window.addEventListener('lau-encuesta-creada', alCrearEncuesta)
})
onBeforeUnmount(() => {
  clearInterval(reloj)
  window.removeEventListener('lau-subir', alSubir)
  window.removeEventListener('lau-cuenta', empezar)
  window.removeEventListener('lau-encuesta-creada', alCrearEncuesta)
})
</script>

<style scoped>
.inicio { min-width: 0; }
.vistas { display: flex; gap: 8px; padding: 10px 16px; overflow-x: auto; scrollbar-width: none; border-top: 1px solid var(--lau-linea); }
.nuevos { inset: 10px 0 auto; display: grid; justify-items: center; pointer-events: none; z-index: 5; }
.nuevos .lau-boton { pointer-events: auto; box-shadow: var(--lau-sombra-2); }
.nota { margin: 0; padding: 0 16px 12px; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.nota a { color: var(--lau-accion); font-weight: 650; }
.pliego { border-top: 1px solid var(--lau-linea); border-bottom: 1px solid var(--lau-linea); background: var(--lau-superficie); }
.pie { display: flex; align-items: center; justify-content: center; width: 100%; margin: 12px 0; color: var(--lau-tinta-2); }
.visita { padding: 14px 16px; background: var(--lau-superficie); }
.visita p { margin: 0 0 10px; }
.visita div { display: flex; flex-wrap: wrap; gap: 4px; }
@media (min-width: 768px) {
  .vistas { padding: 16px 0; border-top: 0; gap: 6px; }
  .vistas .lau-chip { padding-inline: 11px; }
  .nota { padding: 0 0 14px; }
  .pliego { border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); }
  .visita { border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); padding: 18px 24px; }
}
</style>
