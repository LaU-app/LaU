<template>
  <ion-page>
    <CabeceraPagina titulo="Hilo" volver>
      <template #acciones><button v-if="post" type="button" class="lau-icono" aria-label="Más acciones del hilo" @click="masAcciones"><ion-icon :icon="ellipsisHorizontal" aria-hidden="true" /></button></template>
    </CabeceraPagina>
    <ion-content ref="contenido">
      <div v-if="llegaron" slot="fixed" class="nuevas"><button type="button" class="lau-boton lau-boton--primario" @click="mostrarNuevas">{{ plural(llegaron, 'respuesta nueva', 'respuestas nuevas') }}</button></div>
      <div class="lau-grilla">
        <div class="lectura">
          <div v-if="cargando" class="lau-hoja" aria-busy="true"><p class="solo-lector" role="status">Cargando el hilo</p><EsqueletoHilo /></div>
          <EstadoVacio v-else-if="error" :titulo="error.status === 404 ? 'Este hilo no está disponible' : 'No pudimos abrir el hilo'" :texto="error.status === 404 ? 'Puede que lo hayan borrado o que sea solo para seguidores.' : error.message" :accion="error.status === 404 ? '' : 'Reintentar'" pieza="libreta" @accion="cargar" />
          <template v-else-if="post">
            <article class="pregunta lau-hoja">
              <header>
                <router-link class="pregunta__autor" :to="rutaPerfil(post.user)" @click="recordarAvatar($event.currentTarget, post.user?.username)"><Retrato :user="post.user" :lado="48" /><span><strong>{{ post.user?.name }}</strong><small>@{{ post.user?.username }} · <time :datetime="post.created_at" :title="fechaLarga(post.created_at)">{{ hace(post.created_at) }}</time></small></span></router-link>
                <span v-if="post.materia" class="pregunta__materia">{{ post.materia }}</span>
              </header>
              <h1 v-if="partes.titulo" tabindex="-1">{{ partes.titulo }}</h1>
              <p v-if="partes.extracto" class="pregunta__texto"><MentionTextRenderer :text="partes.extracto" /></p>
              <AdjuntoHilo v-if="post.tipo !== 'texto'" :post="post" completo class="pregunta__adjunto" />
              <footer>
                <AccionUtil :contenido="post" clase="hilo" />
                <button v-if="sesion.autenticado" type="button" class="accion" :aria-pressed="post.user_guardo" @click="guardar"><ion-icon :icon="post.user_guardo ? bookmark : bookmarkOutline" aria-hidden="true" /><span>{{ post.user_guardo ? 'Guardado' : 'Guardar' }}</span></button>
                <button type="button" class="accion" @click="compartirHilo(post)"><ion-icon :icon="arrowRedoOutline" aria-hidden="true" /><span>Compartir</span></button>
                <button type="button" class="accion accion--gusta" :aria-pressed="post.user_has_liked" :disabled="gustando" @click="meGusta($event)"><ion-icon :icon="post.user_has_liked ? heart : heartOutline" aria-hidden="true" /><span class="solo-lector">Me gusta</span><NumeroVivo v-if="post.likes_count" :valor="post.likes_count" /></button>
              </footer>
            </article>

            <section class="respuestas" aria-labelledby="titulo-respuestas">
              <header><h2 id="titulo-respuestas">{{ cuantas ? plural(cuantas, 'respuesta', 'respuestas') : 'Todavía sin respuestas' }}</h2>
                <div v-if="raices.length > 1" role="group" aria-label="Orden de las respuestas"><button v-for="o in ordenes" :key="o.id" type="button" :aria-pressed="orden === o.id" @click="ordenar(o.id)">{{ o.texto }}</button></div></header>
              <p v-if="!cuantas" class="respuestas__vacio">{{ post.user_id === sesion.user?.id ? 'Te avisamos cuando alguien responda.' : 'Si sabés algo, una pista corta ya ayuda.' }}</p>
              <ol v-else><RespuestaItem v-for="c in raices" :key="c.id" v-asoma :comentario="c" :autor-hilo="post.user_id" :destacada="destacada" @responder="responderA" @borrar="borrarRespuesta" @reintentar="enviar" @descartar="quitar" /></ol>
            </section>
          </template>
        </div>

        <aside v-if="cabeContexto" class="lau-contexto" aria-label="Contexto del hilo">
          <div v-if="post" class="lado">
            <section class="lado__persona lau-hoja"><Retrato :user="post.user" :lado="56" /><router-link :to="rutaPerfil(post.user)" @click="recordarAvatar($event.currentTarget.parentElement, post.user?.username)">{{ post.user?.name }}</router-link><router-link v-if="post.user_id !== sesion.user?.id && sesion.autenticado" class="lau-boton" :to="`/tabs/chat/${post.user_id}`">Escribirle</router-link></section>
            <section v-if="relacionados.length"><h2 class="lau-seccion">Más de {{ post.materia }}</h2><ul><li v-for="p in relacionados" :key="p.id"><router-link :to="`/tabs/post/${p.id}`"><b>{{ encabezado(p).titulo || encabezado(p).extracto }}</b><small>{{ p.comentarios_count ? plural(p.comentarios_count, 'respuesta', 'respuestas') : 'Sin respuestas' }}</small></router-link></li></ul></section>
          </div>
        </aside>
      </div>
    </ion-content>

    <ion-footer v-if="post" class="ion-no-border responder">
      <form v-if="sesion.autenticado" class="responder__caja" @submit.prevent="mandar">
        <p v-if="respondiendo" class="responder__a">Respondés a <strong>{{ respondiendo.user?.name }}</strong><button type="button" class="lau-icono" aria-label="Responder al hilo en general" @click="respondiendo = null"><ion-icon :icon="close" aria-hidden="true" /></button></p>
        <div class="responder__fila"><Retrato :user="sesion.user" :lado="36" class="responder__yo" /><MentionInput ref="campo" v-model="texto" :placeholder="respondiendo ? 'Tu respuesta' : 'Escribí una respuesta'" etiqueta="Tu respuesta" :max="2000" :alto-max="160" @enter="mandar" />
          <button type="submit" class="responder__enviar" aria-label="Enviar respuesta" :disabled="!texto.trim()"><ion-icon :icon="arrowUp" aria-hidden="true" /></button></div>
      </form>
      <p v-else class="responder__visita"><router-link class="lau-boton lau-boton--primario" to="/login">Entrá para responder</router-link></p>
    </ion-footer>
  </ion-page>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonFooter, IonIcon, IonPage, actionSheetController, alertController, onIonViewDidEnter, onIonViewWillLeave, useIonRouter } from '@ionic/vue'
import { arrowRedoOutline, arrowUp, bookmark, bookmarkOutline, close, ellipsisHorizontal, heart, heartOutline } from 'ionicons/icons'
import MentionInput from '@/components/MentionInput.vue'
import MentionTextRenderer from '@/components/MentionTextRenderer.vue'
import AccionUtil from '@/components/lau/AccionUtil.vue'
import AdjuntoHilo from '@/components/lau/AdjuntoHilo.vue'
import CabeceraPagina from '@/components/lau/CabeceraPagina.vue'
import EsqueletoHilo from '@/components/lau/EsqueletoHilo.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import RespuestaItem from '@/components/lau/RespuestaItem.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import Retrato from '@/components/lau/Retrato.vue'
import foro from '@/services/foroService'
import postsService from '@/services/postsService'
import { encabezado, fechaLarga, hace, plural } from '@/utils/formato'
import { rutaPerfil } from '@/utils/usuario'
import { recordarAvatar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { avisar } from '@/utils/useAvisos'
import { compartirHilo } from '@/utils/compartir'
import { reportarPersona } from '@/utils/reportar'
import { agregarRespuesta, contarRespuestas, ordenarRespuestas, quitarRespuesta } from '@/utils/respuestas'
import { alternarGuardado, emitirCambio } from '@/utils/useUtilidad'
import { useFeed } from '@/utils/useFeed'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'
import { uuid } from '@/utils/uuid'

const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()
const sesion = useSesion()
const { cabeContexto } = useTamano()
const { quitar: quitarDelFeed } = useFeed()
const id = Number(route.params.id) // esta página pertenece a un solo hilo

const contenido = ref(null)
const campo = ref(null)
const post = ref(null)
const raices = ref([])
const cargando = ref(true)
const error = ref(null)
const orden = ref('utiles')
const ordenes = [{ id: 'utiles', texto: 'Más útiles' }, { id: 'recientes', texto: 'Recientes' }]
const destacada = ref(Number(route.query.respuesta) || null)
const texto = ref('')
const respondiendo = ref(null)
const relacionados = ref([])
const pendiente = ref(null)

const partes = computed(() => encabezado(post.value ?? {}))
const cuantas = computed(() => contarRespuestas(raices.value))
const llegaron = computed(() => (pendiente.value ? Math.max(0, contarRespuestas(pendiente.value.comentarios) - cuantas.value) : 0))

function poner(datos) {
  const { comentarios, ...resto } = datos
  post.value = { ...post.value, ...resto }
  raices.value = ordenarRespuestas(comentarios ?? [], orden.value)
  pendiente.value = null
}
const ordenar = (o) => {
  orden.value = o
  raices.value = ordenarRespuestas(raices.value, o)
}

async function cargar() {
  cargando.value = true
  error.value = null
  try {
    poner(await foro.hilo(id))
    if (post.value.materia) foro.feed({ materia: post.value.materia }).then((r) => (relacionados.value = r.data.filter((p) => p.id !== id).slice(0, 4))).catch(() => {})
    await nextTick()
    if (destacada.value) contenido.value?.$el.querySelector(`[data-respuesta="${destacada.value}"]`)?.scrollIntoView({ block: 'center' })
    if (route.query.responder && sesion.autenticado) campo.value?.focus()
  } catch (e) {
    error.value = e
  } finally {
    cargando.value = false
  }
}

/* Actividad nueva: se ofrece, no se inserta mientras alguien lee */
async function revisar() {
  if (!post.value || document.hidden) return
  try {
    const datos = await foro.hilo(id)
    const enviando = raices.value.some((c) => c.estado)
    if (!enviando && contarRespuestas(datos.comentarios) > cuantas.value) pendiente.value = datos
  } catch { /* se intenta en el próximo ciclo */ }
}
const mostrarNuevas = () => pendiente.value && poner(pendiente.value)
let reloj = null
onIonViewDidEnter(() => { reloj ??= setInterval(revisar, 30000) })
onIonViewWillLeave(() => { clearInterval(reloj); reloj = null })
onMounted(cargar)

function responderA(comentario) {
  respondiendo.value = comentario
  nextTick(() => campo.value?.focus())
}

function mandar() {
  const cuerpo = texto.value.trim()
  if (!cuerpo) return
  const provisional = { id: `tmp-${uuid()}`, client_uuid: uuid(), comentario: cuerpo, parent_id: respondiendo.value?.id ?? null, user: { ...sesion.user }, user_id: sesion.user.id, created_at: new Date().toISOString(), children: [], utilidades_count: 0, estado: 'enviando' }
  raices.value = agregarRespuesta(raices.value, provisional)
  texto.value = ''
  respondiendo.value = null
  nextTick(() => contenido.value?.$el.querySelector(`[data-respuesta="${provisional.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
  enviar(provisional)
}
async function enviar(provisional) {
  raices.value = agregarRespuesta(quitarRespuesta(raices.value, provisional.id), { ...provisional, estado: 'enviando' })
  try {
    const guardada = await foro.responder(id, provisional)
    raices.value = agregarRespuesta(quitarRespuesta(raices.value, provisional.id), { ...guardada, children: guardada.children ?? [], utilidades_count: guardada.utilidades_count ?? 0 })
    emitirCambio('hilo', id, { comentarios_count: cuantas.value })
  } catch (e) {
    raices.value = agregarRespuesta(quitarRespuesta(raices.value, provisional.id), { ...provisional, estado: 'error' })
    avisar(e.message, { error: true })
  }
}
const quitar = (c) => (raices.value = quitarRespuesta(raices.value, c.id))

const confirmar = async (header, message, accion) => (await alertController.create({ header, message, buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Borrar', role: 'destructive', handler: accion }] })).present()
const borrarRespuesta = (c) => confirmar('¿Borrar tu respuesta?', 'No se puede deshacer.', async () => {
  try {
    await foro.borrarRespuesta(c.id)
    await cargar()
    emitirCambio('hilo', id, { comentarios_count: cuantas.value })
  } catch (e) { avisar(e.message, { error: true }) }
})
const borrarHilo = () => confirmar('¿Borrar este hilo?', 'También se borran sus respuestas. No se puede deshacer.', async () => {
  try {
    await foro.borrarHilo(id)
    quitarDelFeed(id)
    avisar('Hilo borrado')
    ionRouter.canGoBack() ? ionRouter.back() : router.replace('/tabs/tab1')
  } catch (e) { avisar(e.message, { error: true }) }
})
async function masAcciones() {
  const mio = post.value.user_id === sesion.user?.id
  const hoja = await actionSheetController.create({ header: 'Hilo', buttons: [
    { text: 'Compartir enlace', handler: () => { compartirHilo(post.value) } },
    ...(mio ? [{ text: 'Borrar hilo', role: 'destructive', handler: () => { borrarHilo() } }] : sesion.autenticado ? [{ text: `Reportar a ${post.value.user?.name}`, handler: () => { reportarPersona(post.value.user) } }] : []),
    { text: 'Cerrar', role: 'cancel' },
  ] })
  await hoja.present()
}

async function guardar() {
  const r = await alternarGuardado(post.value)
  if (!r.ok) avisar(r.error.message, { error: true })
}
const gustando = ref(false)
async function meGusta(e) {
  if (!sesion.autenticado) return router.push('/login')
  if (!post.value.user_has_liked) estallar(e?.currentTarget, { stickers: ['corazon', 'corazon', 'corazon'], cantidad: 10 })
  const antes = { user_has_liked: post.value.user_has_liked, likes_count: post.value.likes_count }
  gustando.value = true
  Object.assign(post.value, { user_has_liked: !antes.user_has_liked, likes_count: antes.likes_count + (antes.user_has_liked ? -1 : 1) })
  const r = await postsService.likePost(id)
  Object.assign(post.value, r.success ? { user_has_liked: r.data.user_has_liked, likes_count: r.data.likes_count } : antes)
  if (!r.success) avisar('No pudimos guardar tu «Me gusta».', { error: true })
  gustando.value = false
}
</script>

<style scoped>
.lectura { min-width: 0; padding-bottom: 24px; }
.pregunta { padding: 16px; border-width: 0 0 1px; border-radius: 0; }
.pregunta header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; }
.pregunta__autor { display: flex; align-items: center; gap: 12px; min-width: 0; color: var(--lau-tinta); text-decoration: none; line-height: 1.35; }
.pregunta__autor strong { overflow-wrap: anywhere; }
.pregunta__autor small { display: block; font-size: 0.9375rem; color: var(--lau-tinta-3); overflow-wrap: anywhere; }
.pregunta__materia { padding: 3px 12px; border-radius: 999px; background: var(--lau-accion-suave); color: var(--lau-accion); font-weight: 650; font-size: 0.9375rem; }
.pregunta h1 { margin-top: 14px; font-size: 1.5rem; outline: none; overflow-wrap: anywhere; }
.pregunta__texto { margin: 8px 0 0; font-size: 1.0625rem; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.pregunta__adjunto { margin-top: 14px; }
.pregunta footer { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; margin: 12px -4px -6px; }
.accion { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 44px; min-height: 44px; padding: 0 10px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; cursor: pointer; }
.accion ion-icon { font-size: 1.25rem; }
.accion[aria-pressed='true'] { color: var(--lau-accion); }
.accion--gusta { margin-left: auto; }
.accion--gusta[aria-pressed='true'] { color: var(--lau-peligro); }
.respuestas { padding: 20px 16px 0; }
.respuestas > header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 16px; }
.respuestas h2 { font-size: 1.1875rem; }
.respuestas header div { display: flex; margin-right: -8px; }
.respuestas header button { min-height: 44px; padding: 0 8px; border: 0; background: none; color: var(--lau-tinta-3); font-weight: 600; font-size: 0.9375rem; cursor: pointer; }
.respuestas header button[aria-pressed='true'] { color: var(--lau-tinta); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; text-decoration-color: var(--lau-accion); }
.respuestas ol { margin: 0; padding: 0; }
.respuestas__vacio { margin: 4px 0; color: var(--lau-tinta-2); }
.nuevas { inset: 10px 0 auto; display: grid; justify-items: center; }
.responder { background: var(--lau-superficie); border-top: 1px solid var(--lau-linea); padding-bottom: env(safe-area-inset-bottom); }
.responder__caja { padding: 6px 12px; max-width: 720px; }
.responder__fila { display: flex; align-items: flex-end; gap: 10px; }
.responder__yo { margin-bottom: 4px; }
.responder__enviar { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--lau-marca); color: var(--lau-sobre-marca); font-size: 1.375rem; cursor: pointer; }
.responder__enviar:disabled { background: var(--lau-superficie-2); color: var(--lau-tinta-3); cursor: default; }
.responder__a { display: flex; align-items: center; justify-content: space-between; margin: 0; font-size: 0.9375rem; color: var(--lau-tinta-2); }
.responder__a strong { margin-left: 4px; color: var(--lau-tinta); flex: 1; }
.responder__visita { display: grid; margin: 0; padding: 10px 16px; }
.lado { position: sticky; top: 24px; display: grid; gap: 24px; }
.lado__persona { display: grid; justify-items: center; gap: 10px; padding: 20px 16px; text-align: center; }
.lado__persona a:not(.lau-boton) { color: var(--lau-tinta); font-weight: 650; text-decoration: none; }
.lado ul { display: grid; gap: 2px; margin: 8px -8px 0; padding: 0; list-style: none; }
.lado li a { display: block; padding: 8px; border-radius: var(--lau-r-1); color: var(--lau-tinta); text-decoration: none; line-height: 1.35; }
.lado li b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-weight: 600; font-size: 0.9375rem; }
.lado small { color: var(--lau-tinta-3); font-size: 0.875rem; }
@media (max-width: 379px) { .accion:not(.accion--gusta) span { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; } }
@media (min-width: 768px) { .pregunta { padding: 24px; border-width: 1px; border-radius: var(--lau-r-2); } .pregunta h1 { font-size: 1.75rem; } .respuestas { padding: 24px 0 0; } .responder__caja { margin: 0 auto; padding: 8px 24px; } }
@media (min-width: 1100px) { .responder__caja { margin: 0 24px; padding-inline: 0; } }
@media (hover: hover) { .accion:hover { background: var(--lau-superficie-2); } .lado li a:hover { background: var(--lau-superficie-2); } }
</style>
