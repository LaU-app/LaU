<template>
  <ion-page>
    <ion-content ref="contenido" class="perfil-contenido" :scroll-events="true" @ion-scroll="ficha?.desplazar($event.detail.scrollTop)">
      <ion-refresher slot="fixed" @ion-refresh="refrescar"><ion-refresher-content refreshing-spinner="crescent" /></ion-refresher>
      <div class="perfil" :class="{ 'esta-decorando': borrador }">
        <template v-if="persona">
            <RinconPerfil ref="ficha" :key="persona.id" v-model:elegido="elegido" class="perfil__rincon" :persona="persona" :decorando="Boolean(borrador)" :borrador="borrador">
              <template #izquierda><button v-if="!persona.es_propio" type="button" class="lau-icono" aria-label="Volver" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button></template>
              <template #derecha>
                <router-link v-if="persona.es_propio" class="lau-icono" to="/tabs/ajustes" aria-label="Ajustes"><ion-icon :icon="settingsOutline" aria-hidden="true" /></router-link>
                <button v-else type="button" class="lau-icono" aria-label="Más acciones" @click="masAcciones"><ion-icon :icon="ellipsisHorizontal" aria-hidden="true" /></button>
              </template>
            </RinconPerfil>
          <div class="perfil__identidad">
              <p v-if="persona.carrera || persona.universidad" class="perfil__estudios"><span v-if="persona.insignia" class="perfil__insignia"><ion-icon :icon="ribbonOutline" aria-hidden="true" />{{ persona.insignia }}</span><strong v-if="persona.carrera">{{ persona.carrera.nombre }}</strong><span v-if="persona.universidad">{{ persona.universidad.nombre }}</span></p>
              <p v-if="persona.bio" class="perfil__bio">{{ persona.bio }}</p>
              <div class="perfil__acciones">
                <template v-if="persona.es_propio"><button type="button" class="lau-boton lau-boton--primario" @click="decorar">Decorar</button><button type="button" class="lau-boton" @click="editandoFoto = true">Foto o avatar</button><button type="button" class="lau-boton es-lapiz" aria-label="Editar perfil" @click="editando = 'datos'"><ion-icon :icon="createOutline" aria-hidden="true" /></button></template>
                <template v-else><FollowButton :user-id="persona.id" :initial-follow-status="persona.siguiendo" :followers-count="persona.conteos.seguidores" :nombre="persona.name" @update="alSeguir" /><router-link class="lau-boton" :to="`/tabs/chat/${persona.id}`"><ion-icon :icon="chatbubbleOutline" aria-hidden="true" />Mensaje</router-link></template>
              </div>
              <ul class="perfil__conteos" aria-label="Actividad">
                <li v-if="persona.conteos.sirvio" class="es-util"><b><NumeroVivo :valor="persona.conteos.sirvio" /></b> {{ persona.conteos.sirvio === 1 ? 'marca' : 'marcas' }} de «Me sirve»</li>
                <li><button type="button" @click="abrirLista('seguidores')"><b><NumeroVivo :valor="persona.conteos.seguidores" /></b> {{ persona.conteos.seguidores === 1 ? 'seguidor' : 'seguidores' }}</button></li>
                <li><button type="button" @click="abrirLista('siguiendo')"><b>{{ persona.conteos.siguiendo }}</b> {{ persona.conteos.siguiendo === 1 ? 'seguido' : 'seguidos' }}</button></li>
              </ul>
              <div v-if="persona.intereses.length || persona.es_propio" class="perfil__intereses"><h2 class="solo-lector">Intereses</h2>
                <span v-for="i in persona.intereses" :key="i">{{ i }}</span>
                <button v-if="persona.es_propio && !persona.intereses.length" type="button" class="lau-boton lau-boton--texto" @click="editando = 'intereses'">Elegir intereses</button>
              </div>
          </div>

          <div class="perfil__aportes">
            <DestacadosPerfil :aportes="persona.destacados" />
            <div v-marca class="perfil__pestanas" role="tablist" aria-label="Actividad de la persona" @keydown="flechas">
              <button v-for="t in pestanas" :id="`tab-${t.id}`" :key="t.id" type="button" role="tab" :aria-selected="pestana === t.id" :tabindex="pestana === t.id ? 0 : -1" aria-controls="panel-perfil" @click="elegir(t.id)">{{ t.texto }}<span v-if="t.n !== undefined"> {{ t.n }}</span></button>
            </div>
            <div id="panel-perfil" role="tabpanel" :aria-labelledby="`tab-${pestana}`" :aria-busy="lista.cargando">
              <p v-if="pestana === 'guardados'" class="perfil__privado"><ion-icon :icon="lockClosedOutline" aria-hidden="true" />Solo vos ves lo que guardás.</p>
              <div v-if="lista.cargando && !lista.items.length" class="perfil__pliego"><EsqueletoHilo v-for="i in 2" :key="i" /></div>
              <EstadoVacio v-else-if="lista.error" titulo="No cargó esta parte" :texto="lista.error.message" accion="Reintentar" @accion="cargarLista(true)" />
              <EstadoVacio v-else-if="!lista.items.length" v-bind="vacio" />
              <div v-else class="perfil__pliego">
                <template v-if="pestana === 'respuestas'"><router-link v-for="r in lista.items" :key="r.id" class="aporte" :to="`/tabs/post/${r.post.id}?respuesta=${r.id}`"><small>En «{{ r.post.titulo }}» · {{ hace(r.created_at) }}</small><span>{{ r.comentario }}</span><em v-if="r.utilidades_count">Le sirvió a {{ r.utilidades_count }}</em></router-link></template>
                <HiloItem v-for="p in lista.items" v-else :key="p.id" v-asoma :post="p" />
              </div>
              <button v-if="lista.siguiente" type="button" class="lau-boton lau-boton--texto perfil__mas" :disabled="lista.cargando" @click="cargarLista()">{{ lista.cargando ? 'Cargando…' : 'Ver más' }}</button>
            </div>
          </div>
        </template>
        <div v-else-if="cargando" class="perfil__identidad" aria-busy="true"><p class="solo-lector" role="status">Cargando perfil</p><div class="perfil__hueco"><span class="lau-esqueleto" /><span class="lau-esqueleto" /><span class="lau-esqueleto" /></div></div>
        <EstadoVacio v-else class="perfil__todo" :titulo="error?.status === 404 ? 'No encontramos ese perfil' : 'No cargó el perfil'" :texto="error?.status === 404 ? 'Revisá el usuario o buscalo en Descubrir.' : error?.message" :accion="error?.status === 404 ? '' : 'Reintentar'" pieza="carne" @accion="cargar"><button v-if="puedeVolver" type="button" class="lau-boton lau-boton--texto" @click="volver">Volver</button></EstadoVacio>
      </div>
    </ion-content>
    <EditarPerfil v-if="editando" :persona="persona" :seccion="editando" @cerrar="editando = null" @guardado="actualizar" />
    <DecorarRincon v-if="borrador" v-model:elegido="elegido" :borrador="borrador" @cerrar="borrador = null" @guardado="actualizar" @sumado="ficha.soltar($event)" @borrado="quitarSticker" />
    <EditorRetrato v-if="editandoFoto" :persona="persona" @cerrar="editandoFoto = false" @guardado="actualizar" />
    <ListaPersonas v-if="listaPersonas" :usuario="persona" :clase="listaPersonas" @cerrar="listaPersonas = null" />
  </ion-page>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, actionSheetController, onIonViewWillEnter, onIonViewWillLeave, useIonRouter } from '@ionic/vue'
import { arrowBack, chatbubbleOutline, createOutline, ellipsisHorizontal, lockClosedOutline, ribbonOutline, settingsOutline } from 'ionicons/icons'
import FollowButton from '@/components/FollowButton.vue'
import DestacadosPerfil from '@/components/lau/DestacadosPerfil.vue'
import EsqueletoHilo from '@/components/lau/EsqueletoHilo.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import RinconPerfil from '@/components/lau/RinconPerfil.vue'
import HiloItem from '@/components/lau/HiloItem.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import foro from '@/services/foroService'
import { AuthService } from '@/services/auth'
import { hace } from '@/utils/formato'
import { reportarPersona } from '@/utils/reportar'
import { rinconDe } from '@/utils/rincon'
import { ocultarBarra } from '@/utils/useNavegacion'
import { avisar } from '@/utils/useAvisos'
import { useSesion } from '@/utils/useSesion'

const EditarPerfil = defineAsyncComponent(() => import('@/components/lau/EditarPerfil.vue'))
const DecorarRincon = defineAsyncComponent(() => import('@/components/lau/DecorarRincon.vue'))
const EditorRetrato = defineAsyncComponent(() => import('@/components/lau/EditorRetrato.vue'))
const ListaPersonas = defineAsyncComponent(() => import('@/components/lau/ListaPersonas.vue'))

const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()
const sesion = useSesion()
const usuario = String(route.params.username || 'me')
const esMio = usuario === 'me' || usuario.toLowerCase() === sesion.user?.username?.toLowerCase()

const persona = ref(null)
const ficha = ref(null)
const cargando = ref(true)
const error = ref(null)
const editando = ref(null)
const editandoFoto = ref(false)
const listaPersonas = ref(null)
/* Decorar el rincón: se trabaja sobre una copia; cancelar la descarta y cada cosa vuelve a su lugar */
const contenido = ref(null)
const borrador = ref(null)
const elegido = ref(null)
watch(borrador, (b) => (ocultarBarra.value = Boolean(b)))
onBeforeUnmount(() => (ocultarBarra.value = false))
/** Un sticker propio que se borró sale de lo guardado y de lo que se está armando */
function quitarSticker(valor) {
  for (const r of [borrador.value, persona.value.rincon]) if (r?.objetos) r.objetos = r.objetos.filter((o) => o.valor !== valor)
}
async function decorar() {
  await contenido.value?.$el.scrollToTop(200)
  borrador.value = JSON.parse(JSON.stringify(rinconDe(persona.value)))
  await nextTick()
}
const pestana = ref('hilos')
const lista = reactive({ items: [], siguiente: 1, cargando: false, error: null })
const puedeVolver = computed(() => !esMio && ionRouter.canGoBack())

const pestanas = computed(() => [
  { id: 'hilos', texto: 'Hilos', n: persona.value.conteos.hilos },
  { id: 'respuestas', texto: 'Respuestas', n: persona.value.conteos.respuestas },
  ...(persona.value.es_propio ? [{ id: 'guardados', texto: 'Guardados' }] : []),
])
const vacio = computed(() => {
  const mio = persona.value.es_propio
  return {
    hilos: { titulo: mio ? 'Todavía no publicaste' : 'Sin hilos por ahora', texto: mio ? 'Tu primera pregunta o recurso aparece aquí.' : `Cuando ${persona.value.name.split(' ')[0]} publique, lo vas a ver aquí.` },
    respuestas: { titulo: 'Sin respuestas por ahora', texto: mio ? 'Lo que respondás aparece aquí, con cuántas personas le sirvió.' : '' },
    guardados: { titulo: 'No guardaste nada todavía', texto: 'Tocá el marcador de un hilo para encontrarlo después.' },
  }[pestana.value]
})

async function cargar() {
  cargando.value = true
  error.value = null
  try {
    persona.value = await foro.perfil(usuario)
    if (!lista.items.length) cargarLista(true)
  } catch (e) {
    error.value = e
  } finally {
    cargando.value = false
  }
}
let turno = 0
async function cargarLista(desdeCero = false) {
  const mio = ++turno
  if (desdeCero) Object.assign(lista, { items: [], siguiente: 1 })
  if (!lista.siguiente) return
  Object.assign(lista, { cargando: true, error: null })
  try {
    const pedir = { hilos: (p) => foro.hilosDe(usuario, p), respuestas: (p) => foro.respuestasDe(usuario, p), guardados: foro.guardados }[pestana.value]
    const { data, meta } = await pedir(lista.siguiente)
    if (mio !== turno) return
    const vistos = new Set(lista.items.map((x) => x.id))
    lista.items = [...lista.items, ...data.filter((x) => !vistos.has(x.id))]
    lista.siguiente = meta.siguiente
  } catch (e) {
    if (mio === turno) lista.error = e
  } finally {
    if (mio === turno) lista.cargando = false
  }
}
function elegir(id) {
  if (pestana.value === id) return
  pestana.value = id
  cargarLista(true)
}
function flechas(e) {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
  const ids = pestanas.value.map((t) => t.id)
  const id = ids[(ids.indexOf(pestana.value) + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]
  elegir(id)
  document.getElementById(`tab-${id}`)?.focus()
}
async function refrescar(e) {
  await Promise.all([cargar(), cargarLista(true)])
  e.target.complete()
}
function actualizar(datos) {
  persona.value = datos
  // La sesión guardada alimenta el avatar de toda la app
  AuthService.setUser({ ...AuthService.getUser(), name: datos.name, username: datos.username, email: datos.email, imagen_url: datos.imagen_url, retrato: datos.retrato }, localStorage.getItem('remember_me') === 'true')
}
function alSeguir({ isFollowing, followersCount }) {
  persona.value.siguiendo = isFollowing
  persona.value.conteos.seguidores = followersCount
}
const abrirLista = (clase) => (listaPersonas.value = clase)
const volver = () => (ionRouter.canGoBack() ? ionRouter.back() : router.replace('/tabs/tab1'))
async function masAcciones() {
  const hoja = await actionSheetController.create({ header: persona.value.name, buttons: [
    { text: 'Copiar enlace del perfil', handler: () => { navigator.clipboard.writeText(`${window.location.origin}/tabs/perfil/${persona.value.username}`).then(() => avisar('Enlace copiado')).catch(() => {}) } },
    { text: `Reportar a ${persona.value.name}`, handler: () => { reportarPersona(persona.value) } },
    { text: 'Cerrar', role: 'cancel' },
  ] })
  await hoja.present()
}

// ?editar=datos|intereses|foto abre el editor que corresponde, también si el perfil ya estaba cargado
function atenderPedido() {
  const que = route.query.editar
  if (!esMio || !que || !persona.value) return
  if (que === 'foto') editandoFoto.value = true
  else if (que === 'rincon') decorar()
  else editando.value = que === 'datos' ? 'datos' : 'intereses'
  router.replace({ path: route.path, query: {} })
}
onMounted(async () => {
  await cargar()
  atenderPedido()
})
let yaEntro = false
onIonViewWillEnter(() => {
  ficha.value?.recibir()
  // Al volver se actualiza en silencio; la entrada animada no se repite
  if (yaEntro) atenderPedido()
  if (yaEntro && persona.value) foro.perfil(usuario).then((d) => (persona.value = d)).catch(() => {})
  yaEntro = true
})
onIonViewWillLeave(() => {
  borrador.value = null
  ficha.value?.cancelar()
})
</script>

<style scoped>
.perfil { padding: var(--ion-safe-area-top, 0px) 16px 24px; }
.perfil__rincon { margin: 0 -16px; }
.perfil__identidad { position: relative; text-align: center; }
/* Mientras se decora, lo demás se aparta: solo importa el rincón */
.perfil > :not(.perfil__rincon) { transition: opacity 220ms ease; }
.perfil.esta-decorando > :not(.perfil__rincon) { opacity: 0; pointer-events: none; }
.perfil__estudios { display: grid; justify-items: center; margin: 2px 0 0; line-height: 1.4; }
.perfil__estudios > span:not(.perfil__insignia) { color: var(--lau-tinta-2); }
.perfil__insignia { display: inline-flex; align-items: center; gap: 5px; margin-bottom: 4px; padding: 1px 10px; border-radius: 999px; background: var(--lau-util-suave); color: var(--lau-util); font-weight: 650; font-size: 0.9375rem; }
.perfil__acciones .es-lapiz { flex: 0 0 48px; padding: 0; }
.perfil__bio { max-width: 44ch; margin: 12px auto 0; text-wrap: pretty; overflow-wrap: anywhere; }
.perfil__acciones { display: flex; justify-content: center; gap: 8px; margin-top: 16px; }
.perfil__acciones > * { flex: 1 1 0; max-width: 200px; }
.perfil__conteos { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0 14px; margin: 8px 0 0; padding: 0; list-style: none; color: var(--lau-tinta-2); }
.perfil__conteos button { min-height: 44px; padding: 0 2px; border: 0; background: none; color: inherit; cursor: pointer; }
.perfil__conteos b { color: var(--lau-tinta); font-variant-numeric: tabular-nums; }
.perfil__conteos .es-util { flex-basis: 100%; text-align: center; margin-top: 6px; }
.perfil__conteos .es-util, .perfil__conteos .es-util b { color: var(--lau-util); font-weight: 650; }
.perfil__intereses { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 6px; }
.perfil__intereses span { padding: 4px 12px; border-radius: 999px; background: var(--lau-superficie-2); font-size: 0.9375rem; font-weight: 600; }
.perfil__aportes { min-width: 0; margin-top: 28px; }
.perfil__pestanas { display: flex; gap: 4px; margin: 28px -16px 0; padding: 0 8px; border-bottom: 1px solid var(--lau-linea); }
.perfil__pestanas button { position: relative; min-height: 48px; padding: 0 10px; border: 0; background: none; color: var(--lau-tinta-2); font-weight: 650; cursor: pointer; }
.perfil__pestanas button span { margin-left: 5px; font-weight: 400; color: var(--lau-tinta-3); }
.perfil__pestanas button[aria-selected='true'] { color: var(--lau-tinta); }
.perfil__privado { display: flex; align-items: center; gap: 8px; margin: 14px 0; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.perfil__pliego { margin: 0 -16px; background: var(--lau-superficie); border-bottom: 1px solid var(--lau-linea); }
.aporte { display: grid; gap: 4px; padding: 16px; color: var(--lau-tinta); text-decoration: none; }
.aporte + .aporte { border-top: 1px solid var(--lau-linea); }
.aporte small { font-size: 0.9375rem; color: var(--lau-tinta-2); overflow-wrap: anywhere; }
.aporte span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; white-space: pre-line; overflow-wrap: anywhere; }
.aporte em { font-style: normal; font-weight: 650; font-size: 0.9375rem; color: var(--lau-util); }
.perfil__mas { display: flex; margin: 10px auto; }
.perfil__hueco { display: grid; justify-items: center; gap: 12px; padding-top: 44px; }
.perfil__hueco span:nth-child(1) { width: 100%; height: 178px; border-radius: var(--lau-r-3); }
.perfil__hueco span:nth-child(2) { width: 200px; height: 28px; }
.perfil__hueco span:nth-child(3) { width: 140px; height: 18px; }
@media (min-width: 768px) {
  .perfil { padding: 0 24px 48px; }
  .perfil__rincon { margin: 0 -24px; }
  .perfil__pestanas { margin-inline: 0; padding: 0; }
  .perfil__pliego { margin: 16px 0 0; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); }
}
/* En escritorio la ficha es la identidad lateral y se queda a la vista */
@media (min-width: 960px) {
  .perfil { display: grid; grid-template-columns: 300px minmax(0, 692px) minmax(0, 1fr); gap: 32px; align-items: start; }
  .perfil__rincon { grid-column: 1 / -1; margin-bottom: -12px; }
  .perfil__identidad { position: sticky; top: 20px; }
  .perfil__aportes { margin-top: 0; }
  .perfil__todo { grid-column: 1 / -1; }
}
@media (hover: hover) { .perfil__conteos button:hover { text-decoration: underline; text-underline-offset: 3px; } .aporte:hover { background: var(--lau-superficie-2); } }
</style>
