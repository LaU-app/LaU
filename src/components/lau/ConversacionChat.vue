<template>
  <section class="charla" :aria-label="c.persona ? `Conversación con ${c.persona.name}` : 'Conversación'">
    <header class="charla__cabeza">
      <button v-if="esMovil" type="button" class="lau-icono" aria-label="Volver a mensajes" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
      <router-link v-if="c.persona" class="charla__persona" :to="rutaPerfil(c.persona)" @click="recordarAvatar($event.currentTarget, c.persona.username)"><Retrato :user="c.persona" :lado="40" /><span><strong>{{ c.persona.name }}</strong><small aria-live="polite">{{ c.escribiendo ? 'Escribiendo…' : c.persona.is_online ? 'En línea' : `@${c.persona.username}` }}</small></span></router-link>
      <span v-else class="charla__persona" />
      <button v-if="c.persona" type="button" class="lau-icono" aria-label="Detalles de la conversación" @click="abrirDetalles"><ion-icon :icon="informationCircleOutline" aria-hidden="true" /></button>
    </header>
    <p v-if="sinConexion" class="charla__corte" role="status">Reconectando. Lo que escribás se envía por la red normal.</p>

    <div ref="rollo" class="charla__rollo" @scroll.passive="alDeslizar">
      <p v-if="c.estado === 'cargando'" class="charla__nota" role="status">Abriendo conversación…</p>
      <EstadoVacio v-else-if="c.estado === 'error'" :titulo="c.error.status === 404 ? 'No encontramos a esa persona' : 'No abrió la conversación'" :texto="c.error.message" :accion="c.error.status === 404 ? '' : 'Reintentar'" @accion="cargar" />
      <template v-else>
        <button v-if="c.hayMas" type="button" class="lau-boton lau-boton--texto charla__antes" :disabled="c.cargandoAntes" @click="traerAnteriores">{{ c.cargandoAntes ? 'Cargando…' : 'Ver mensajes anteriores' }}</button>
        <p v-else-if="!c.mensajes.length" class="charla__nota">Es el inicio de tu conversación con {{ c.persona?.name }}.</p>
        <div role="log" aria-label="Mensajes"><ol>
          <template v-for="(m, i) in c.mensajes" :key="m.id">
            <li v-if="cambiaDia(i)" class="charla__dia"><span>{{ diaDeChat(m.created_at) }}</span></li>
            <li class="mensaje" :class="{ 'es-mio': mio(m), 'es-seguido': seguido(i) }" :data-mensaje="m.id">
              <span class="solo-lector">{{ mio(m) ? 'Vos' : c.persona?.name }}: </span>
              <div class="mensaje__globo" :class="{ 'es-solo-foto': esImagen(m) && !m.body }">
                <button v-if="esImagen(m)" type="button" class="mensaje__foto" aria-label="Ver imagen" @click="visor = urlAdjunto(m)"><img :src="urlAdjunto(m)" alt="Imagen enviada" loading="lazy" @load="pegado && alFinal()" /></button>
                <a v-else-if="urlAdjunto(m)" class="mensaje__archivo" :href="urlAdjunto(m)" target="_blank" rel="noopener"><ion-icon :icon="documentTextOutline" aria-hidden="true" />{{ m.attachment_name || m.local?.nombre || 'Archivo' }}</a>
                <ProductLinkPreview v-if="producto(m)" :product-id="producto(m).id" @open="(id) => router.push(`/tabs/marketplace/product/${id}`)" />
                <p v-if="cuerpo(m)"><MentionTextRenderer :text="cuerpo(m)" /></p>
              </div>
              <p v-if="m.estado === 'error'" class="mensaje__falla" role="alert">{{ m.error }} <button type="button" @click="reintentar(m)">Reintentar</button><button type="button" @click="descartar(m)">Descartar</button></p>
              <p v-else-if="ultimoDeGrupo(i)" class="mensaje__pie">{{ hora(m.created_at) }}<template v-if="mio(m)"> · {{ m.estado === 'enviando' ? 'Enviando…' : Number(m.seen) ? 'Visto' : 'Enviado' }}</template></p>
            </li>
          </template>
          <Transition name="tecleo"><li v-if="c.escribiendo" class="mensaje tecleo" aria-hidden="true"><div class="mensaje__globo"><i /><i /><i /></div></li></Transition>
        </ol></div>
      </template>
    </div>
    <button v-if="nuevosAbajo" type="button" class="lau-boton lau-boton--primario charla__nuevos" @click="alFinal(true)"><ion-icon :icon="arrowDown" aria-hidden="true" />Mensaje nuevo</button>

    <form v-if="c.estado === 'listo'" class="charla__escribir" @submit.prevent="mandar">
      <div v-if="productoAdjunto" class="charla__adjunto"><span>Vas a compartir un producto del Marketplace</span><button type="button" class="lau-icono" aria-label="Quitar producto" @click="productoAdjunto = null"><ion-icon :icon="close" aria-hidden="true" /></button></div>
      <div v-if="archivo" class="charla__adjunto"><img v-if="vistaArchivo" :src="vistaArchivo" alt="" /><span>{{ archivo.name }} · {{ peso(archivo.size) }}</span><button type="button" class="lau-icono" aria-label="Quitar adjunto" @click="ponerArchivo(null)"><ion-icon :icon="close" aria-hidden="true" /></button></div>
      <div class="charla__fila">
        <button type="button" class="lau-icono" aria-label="Adjuntar foto o archivo" @click="adjuntar"><ion-icon :icon="attachOutline" aria-hidden="true" /></button>
        <MentionInput ref="campo" v-model="texto" placeholder="Escribí un mensaje" etiqueta="Mensaje" :max="5000" :alto-max="140" :enviar-con-enter="!esMovil" @enter="mandar" @update:model-value="(t) => t && avisarEscritura()" />
        <button type="submit" class="charla__enviar" aria-label="Enviar mensaje" :disabled="!puede"><ion-icon :icon="arrowUp" aria-hidden="true" /></button>
      </div>
    </form>

    <DialogoLau v-if="detalles" titulo="Detalles" :ancho="460" @cerrar="detalles = false">
      <div class="detalles"><Retrato :user="c.persona" :lado="88" /><h3>{{ c.persona.name }}</h3><p>@{{ c.persona.username }}</p>
        <button type="button" class="lau-boton" :aria-pressed="c.favorita" @click="alternarFavorita"><ion-icon :icon="c.favorita ? star : starOutline" aria-hidden="true" />{{ c.favorita ? 'En favoritos' : 'Agregar a favoritos' }}</button>
        <h4 class="lau-seccion">Fotos compartidas</h4><p v-if="!fotos.length">Todavía no compartieron fotos.</p><div v-else class="detalles__fotos"><button v-for="f in fotos" :key="f.id" type="button" aria-label="Ver foto compartida" @click="visor = getFullImageUrl(f.url)"><img :src="getFullImageUrl(f.url)" alt="" loading="lazy" /></button></div>
      </div>
    </DialogoLau>
    <!-- Cambia esta línea al final del template: -->
    <FullScreenImageViewer
      :is-open="Boolean(visor)"
      :image-url="visor || ''"
      :cierre-nativo="true"
      @close="cerrarVisor"
    />
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonIcon, useIonRouter } from '@ionic/vue'
import { arrowBack, arrowDown, arrowUp, attachOutline, close, documentTextOutline, informationCircleOutline, star, starOutline } from 'ionicons/icons'
import MentionInput from '@/components/MentionInput.vue'
import MentionTextRenderer from '@/components/MentionTextRenderer.vue'
import DialogoLau from './DialogoLau.vue'
import EstadoVacio from './EstadoVacio.vue'
import Retrato from './Retrato.vue'
import chatService from '@/services/chatService'
import { diaDeChat, hora, peso } from '@/utils/formato'
import { elegirArchivo } from '@/utils/fotos'
import { getFullImageUrl } from '@/utils/imageUtils'
import { extractProductLink, productUrl } from '@/utils/productLink'
import { recordarAvatar, saltar } from '@/utils/movimiento'
import { rutaPerfil } from '@/utils/usuario'
import { avisar } from '@/utils/useAvisos'
import { crearConversacion, useBandeja } from '@/utils/useChat'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'

const ProductLinkPreview = defineAsyncComponent(() => import('@/components/marketplace/ProductLinkPreview.vue'))
// En <script setup>
import FullScreenImageViewer from '@/components/FullScreenImageViewer.vue'

const props = defineProps({ id: { type: Number, required: true } })
const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()
const sesion = useSesion()
const { esMovil } = useTamano()
const { sinConexion } = useBandeja()
const rollo = ref(null)
const campo = ref(null)
const texto = ref('')
const archivo = ref(null)
const vistaArchivo = ref(null)
const visor = ref(null)
const detalles = ref(false)
const fotos = ref([])
const nuevosAbajo = ref(false)
let pegado = true // la lectura está al final

const conversacion = crearConversacion(props.id, { alLlegar: () => (pegado ? alFinal() : (nuevosAbajo.value = true)) })
const { c, cargar: cargarMensajes, anteriores, reintentar, descartar, avisarEscritura, alternarFavorita } = conversacion

const mio = (m) => Number(m.from_id) === sesion.user?.id
const minutos = (a, b) => Math.abs(Date.parse(a.created_at) - Date.parse(b.created_at)) / 60000
const cambiaDia = (i) => i === 0 || diaDeChat(c.mensajes[i].created_at) !== diaDeChat(c.mensajes[i - 1].created_at)
const seguido = (i) => i > 0 && !cambiaDia(i) && mio(c.mensajes[i]) === mio(c.mensajes[i - 1]) && minutos(c.mensajes[i], c.mensajes[i - 1]) < 5
const ultimoDeGrupo = (i) => i === c.mensajes.length - 1 || !seguido(i + 1)
const urlAdjunto = (m) => (m.attachment_url ? getFullImageUrl(m.attachment_url) : m.local?.url ?? null)
const esImagen = (m) => Boolean(urlAdjunto(m)) && (/^image\//.test(m.local?.tipo ?? '') || /^(png|jpe?g|gif|webp)$/i.test(m.attachment_type ?? ''))
const producto = (m) => extractProductLink(m.body)
const cuerpo = (m) => (producto(m) ? producto(m).rest : m.body)
const productoAdjunto = ref(Number(route.query.product) || null)
const puede = computed(() => Boolean(texto.value.trim() || archivo.value || productoAdjunto.value))

// Un mensaje nuevo sube a su lugar; el historial aparece quieto
watch(() => c.mensajes.at(-1)?.id, (id, antes) => {
  const el = antes && id && document.querySelector(`[data-mensaje="${id}"]`)
  if (!el) return
  const mia = el.classList.contains('es-mio')
  el.style.transformOrigin = mia ? '100% 100%' : '0 100%'
  saltar(el, { transform: mia ? 'translateY(56px) scale(0.55)' : 'translate(-18px, 14px) scale(0.6)', opacity: 0 })
}, { flush: 'post' })
function alFinal(suave = false) {
  nuevosAbajo.value = false
  pegado = true
  nextTick(() => rollo.value?.scrollTo({ top: rollo.value.scrollHeight, behavior: suave ? 'smooth' : 'auto' }))
}
function alDeslizar() {
  const el = rollo.value
  pegado = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  if (pegado) nuevosAbajo.value = false
  if (el.scrollTop < 120) traerAnteriores()
}

function limpiarBloqueoScroll() {
  const hayOverlay = document.querySelector(
    'ion-modal.modal-default, ion-modal[is-open="true"], ion-alert, ion-action-sheet, ion-popover'
  )
  if (hayOverlay) return

  document.body.classList.remove('backdrop-no-scroll')
  document.body.style.removeProperty('overflow')
  document.body.style.removeProperty('pointer-events')
  document.documentElement.style.removeProperty('overflow')
}

function cerrarVisor() {
  visor.value = null
  requestAnimationFrame(() => limpiarBloqueoScroll())
}
/** Los mensajes viejos entran arriba sin mover lo que se está leyendo */
async function traerAnteriores() {
  if (!c.hayMas || c.cargandoAntes) return
  const el = rollo.value
  const desdeAbajo = el.scrollHeight - el.scrollTop
  try {
    await anteriores()
    await nextTick()
    el.scrollTop = el.scrollHeight - desdeAbajo
  } catch {
    avisar('No pudimos traer los mensajes anteriores.', { error: true })
  }
}
async function cargar() {
  await cargarMensajes()
  if (c.estado !== 'listo') return
  alFinal()
  if (productoAdjunto.value && !texto.value) texto.value = 'Hola, me interesa este producto. ¿Sigue disponible?'
  if (!esMovil.value) nextTick(() => campo.value?.focus())
}

function ponerArchivo(f) {
  if (vistaArchivo.value) URL.revokeObjectURL(vistaArchivo.value)
  archivo.value = f
  vistaArchivo.value = f?.type.startsWith('image/') ? URL.createObjectURL(f) : null
}
async function adjuntar() {
  const f = await elegirArchivo('image/*,.pdf,.doc,.docx,.zip,.txt')
  if (!f) return
  if (f.size > 20 * 1024 * 1024) avisar('El archivo pesa más de 20 MB.', { error: true })
  else ponerArchivo(f)
  campo.value?.focus()
}
function mandar() {
  if (!puede.value) return
  const cuerpoFinal = [texto.value.trim(), productoAdjunto.value ? productUrl(productoAdjunto.value) : ''].filter(Boolean).join('\n')
  conversacion.enviar(cuerpoFinal, archivo.value)
  texto.value = ''
  archivo.value = null
  vistaArchivo.value = null
  if (productoAdjunto.value) {
    productoAdjunto.value = null
    router.replace({ query: {} })
  }
  alFinal()
  campo.value?.focus()
}
async function abrirDetalles() {
  detalles.value = true
  fotos.value = await chatService.getSharedPhotos(props.id).then((r) => r.data).catch(() => [])
}
const volver = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/chat', 'back', 'replace'))

const porPush = ({ detail }) => String(detail?.data?.chat_user_id) === String(props.id) && conversacion.sincronizar()
onMounted(() => {
  cargar()
  window.addEventListener('pushNotificationReceived', porPush)
})
onBeforeUnmount(() => {
  window.removeEventListener('pushNotificationReceived', porPush)
  ponerArchivo(null)
  conversacion.cerrar()
})
defineExpose({
  entrar() {
    conversacion.entrar()
    // Al volver a una conversación que quedó viva se trae lo que llegó mientras tanto
    conversacion.sincronizar()
  },
  salir: conversacion.salir,
})
</script>

<style scoped>
.charla { position: relative; display: flex; flex-direction: column; flex: 1; min-width: 0; height: 100%; background: var(--lau-papel); }
.charla__cabeza { display: flex; align-items: center; gap: 2px; min-height: 60px; padding: calc(4px + var(--ion-safe-area-top, 0px)) 8px 4px 6px; border-bottom: 1px solid var(--lau-linea); }
.charla__persona { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; min-height: 48px; padding: 4px 6px; border-radius: var(--lau-r-1); color: var(--lau-tinta); text-decoration: none; line-height: 1.25; }
.charla__persona > span:last-child { display: grid; min-width: 0; }
.charla__persona :is(strong, small) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.charla__persona small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.charla__corte { margin: 0; padding: 8px 16px; background: var(--lau-encuesta-suave); font-size: 0.9375rem; text-align: center; }
.charla__rollo { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 16px; }
.charla__nota { padding: 24px 0; text-align: center; color: var(--lau-tinta-2); }
.charla__antes { display: flex; margin: 0 auto 8px; }
ol { display: grid; margin: 0; padding: 0; list-style: none; }
.charla__dia { display: grid; justify-items: center; margin: 16px 0 6px; font-size: 0.875rem; color: var(--lau-tinta-3); }
.charla__dia span::first-letter { text-transform: uppercase; }
.mensaje { display: grid; justify-items: start; margin-top: 12px; max-width: min(82%, 520px); }
.mensaje.es-seguido { margin-top: 3px; }
.mensaje.es-mio { justify-self: end; justify-items: end; }
.mensaje__globo { min-width: 0; max-width: 100%; padding: 9px 14px; border: 1px solid var(--lau-linea); border-radius: 18px 18px 18px 6px; background: var(--lau-superficie); overflow: hidden; }
.es-mio .mensaje__globo { border-color: transparent; border-radius: 18px 18px 6px 18px; background: var(--lau-marca); color: var(--lau-sobre-marca); }
.es-mio .mensaje__globo :deep(a) { color: inherit; text-decoration: underline; }
.mensaje__globo p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.mensaje__globo.es-solo-foto { padding: 4px; }
.mensaje__foto { display: block; margin: 0 0 4px; padding: 0; border: 0; background: none; cursor: zoom-in; }
.es-solo-foto .mensaje__foto { margin: 0; }
.mensaje__foto img { display: block; max-width: min(260px, 100%); max-height: 300px; border-radius: 14px; }
.mensaje__archivo { display: flex; align-items: center; gap: 8px; min-height: 44px; color: var(--lau-accion); font-weight: 600; overflow-wrap: anywhere; }
.mensaje__pie { margin: 3px 6px 0; font-size: 0.8125rem; color: var(--lau-tinta-3); }
.mensaje__falla { margin: 2px 0 0; font-size: 0.9375rem; color: var(--lau-peligro); }
.mensaje__falla button { min-height: 44px; padding: 0 8px; border: 0; background: none; color: inherit; font-weight: 650; text-decoration: underline; cursor: pointer; }
.charla__nuevos { position: absolute; left: 50%; bottom: 84px; translate: -50% 0; box-shadow: var(--lau-sombra-2); }
.charla__escribir { padding: 6px 10px calc(6px + env(safe-area-inset-bottom)); border-top: 1px solid var(--lau-linea); background: var(--lau-superficie); }
.charla__fila { display: flex; align-items: flex-end; gap: 6px; }
.charla__enviar { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--lau-marca); color: var(--lau-sobre-marca); font-size: 1.375rem; cursor: pointer; }
.charla__enviar:disabled { background: var(--lau-superficie-2); color: var(--lau-tinta-3); cursor: default; }
.charla__adjunto { display: flex; align-items: center; gap: 10px; margin: 2px 4px 6px; padding: 6px 6px 6px 12px; border-radius: var(--lau-r-1); background: var(--lau-superficie-2); font-size: 0.9375rem; }
.charla__adjunto span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.charla__adjunto img { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; }
.detalles { display: grid; justify-items: center; gap: 6px; text-align: center; }
.detalles h3 { font-size: 1.375rem; margin-top: 6px; }
.detalles p { margin: 0 0 8px; color: var(--lau-tinta-2); }
.detalles h4 { justify-self: start; margin-top: 20px; }
.detalles__fotos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 100%; }
.detalles__fotos button { padding: 0; border: 0; border-radius: var(--lau-r-1); overflow: hidden; aspect-ratio: 1; cursor: zoom-in; }
.detalles__fotos img { width: 100%; height: 100%; object-fit: cover; }
@media (min-width: 768px) { .charla__cabeza { padding: 6px 12px; } .charla__rollo { padding: 16px 24px; } .charla__escribir { padding: 8px 16px; } }
@media (hover: hover) { a.charla__persona:hover strong { text-decoration: underline; text-underline-offset: 3px; } }
.tecleo .mensaje__globo { display: flex; gap: 5px; padding: 14px 15px; }
.tecleo i { width: 8px; height: 8px; border-radius: 50%; background: var(--lau-tinta-3); animation: tecleo 900ms ease-in-out infinite; }
.tecleo i:nth-child(2) { animation-delay: 130ms; } .tecleo i:nth-child(3) { animation-delay: 260ms; }
@keyframes tecleo { 0%, 60%, 100% { transform: none; opacity: 0.45; } 30% { transform: translateY(-6px); opacity: 1; } }
.tecleo-enter-active { transition: transform 380ms var(--lau-asiento), opacity 140ms ease; transform-origin: 0 100%; } .tecleo-leave-active { transition: opacity 100ms ease; }
.tecleo-enter-from { transform: scale(0.4); opacity: 0; } .tecleo-leave-to { opacity: 0; }
.charla__enviar { transition: transform 320ms var(--lau-asiento), opacity 160ms ease; } .charla__enviar:not(:disabled):active { transform: translateY(-7px) scale(0.92); }
</style>
