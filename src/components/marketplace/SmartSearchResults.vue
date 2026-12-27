<template>
  <section class="ai-search" :class="`is-${status}`" aria-live="polite">
    <header class="ai-head">
      <span class="ai-icon" aria-hidden="true"><ion-icon :icon="sparkles" aria-hidden="true"/></span>
      <div class="ai-title">
        <b>{{ status === 'thinking' ? 'Dejame ver' : status === 'error' ? 'No me salió' : 'Te busqué esto' }}</b>
        <Transition name="swap" mode="out-in">
          <span :key="subtitle">{{ subtitle }}</span>
        </Transition>
      </div>
      <button type="button" class="ai-close" aria-label="Tus chats con el asistente" @click="router.push('/asistente')"><ion-icon :icon="timeOutline" aria-hidden="true"/></button>
      <button type="button" class="ai-close" aria-label="Ocultar búsqueda inteligente" @click="$emit('dismiss')"><ion-icon :icon="closeOutline" aria-hidden="true"/></button>
    </header>

    <!-- Pensando: esqueleto con brillo mientras el servidor evalúa -->
    <div v-if="status === 'thinking'" class="ai-skeleton" aria-hidden="true">
      <i class="sk-line w70"/><i class="sk-line w45"/>
      <div class="sk-card"><i class="sk-thumb"/><span><i class="sk-line w80"/><i class="sk-line w50"/><i class="sk-line w30"/></span></div>
    </div>

    <p v-else-if="status === 'error'" class="ai-error" role="alert">
      {{ error }} <button type="button" class="study-link" @click="$emit('retry')">Reintentar</button>
    </p>

    <template v-else-if="plan">
      <div class="ai-answer">
        <b>{{ plan.message.title }}</b>
        <p v-for="line in plan.message.body" :key="line">{{ line }}</p>
      </div>

      <TransitionGroup name="card" tag="div" class="ai-cards" appear>
        <article v-for="(rec, i) in plan.recommendations.slice(0, 3)" :key="rec.product.id" class="ai-card" :class="{ top: rec.recommended }" :style="{ '--i': i }">
          <span v-if="rec.recommended" class="top-flag"><ion-icon :icon="sparkles" aria-hidden="true"/>La que mejor calza</span>

          <button type="button" class="card-main" @click="$emit('open', rec.product.id)">
            <span class="thumb"><img v-if="rec.product.image_url" :src="rec.product.image_url" :alt="rec.product.name"/><ion-icon v-else :icon="cubeOutline" aria-hidden="true"/></span>
            <span class="info">
              <b>{{ rec.product.name }}</b>
              <span class="store">{{ rec.store.name }}<VerifiedBadge compact :paypal="rec.store.accepts_paypal"/></span>
              <span class="price">${{ rec.product.price }} <small>{{ rec.product.currency }}</small></span>
            </span>
            <span class="match-ring" :class="matchLevel(rec.match_probability).tone" role="img" :aria-label="`${Math.round(rec.match_probability * 100)} % de coincidencia`">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle class="match-ring-track" cx="20" cy="20" r="16"/>
                <circle class="match-ring-value" cx="20" cy="20" r="16" :style="{ '--p': rec.match_probability }"/>
              </svg>
              <b>{{ Math.round(rec.match_probability * 100) }}<small>%</small></b>
            </span>
          </button>
          <p class="match-text"><i :class="matchLevel(rec.match_probability).tone"/>{{ matchLevel(rec.match_probability).text }}</p>

          <!-- Por qué: frase real elegida por el modelo + razones calculadas -->
          <div v-if="rec.highlight || rec.reasons.length" class="why">
            <span class="why-title">Por qué te lo recomiendo</span>
            <blockquote v-if="rec.highlight">
              <ion-icon :icon="chatbubbleEllipsesOutline" aria-hidden="true"/>
              <span>«{{ rec.highlight }}»<small>Del detalle del producto</small></span>
            </blockquote>
            <ul v-if="rec.reasons.length">
              <li v-for="reason in rec.reasons" :key="reason"><ion-icon :icon="checkmarkCircle" aria-hidden="true"/>{{ reason }}</li>
            </ul>
          </div>

          <ul class="facts" aria-label="Datos del producto">
            <li :class="{ low: rec.product.stock <= 3 }"><ion-icon :icon="cubeOutline" aria-hidden="true"/>{{ stockText(rec.product.stock) }}</li>
            <li v-if="conditionText(rec.product.condition)"><ion-icon :icon="ribbonOutline" aria-hidden="true"/>{{ conditionText(rec.product.condition) }}</li>
            <li v-if="rec.product.category"><ion-icon :icon="pricetagOutline" aria-hidden="true"/>{{ rec.product.category }}</li>
            <li v-if="rec.product.campus" class="campus"><ion-icon :icon="schoolOutline" aria-hidden="true"/>Se entrega en {{ rec.product.campus }}</li>
            <li v-if="rec.product.delivery_point"><ion-icon :icon="locationOutline" aria-hidden="true"/>{{ rec.product.delivery_point }}</li>
          </ul>
          <p v-if="rec.product.description" class="desc">{{ rec.product.description }}</p>

          <!-- Reseñas y videos (YouTube filtrado por el modelo) -->
          <div class="videos">
            <button type="button" class="videos-toggle" :aria-expanded="openVideos === rec.product.id" @click="toggleVideos(rec.product.id)">
              <ion-icon :icon="logoYoutube" aria-hidden="true"/>Reseñas, videos y web
              <ion-icon class="chev" :class="{ open: openVideos === rec.product.id }" :icon="chevronDownOutline" aria-hidden="true"/>
            </button>
            <div v-if="openVideos === rec.product.id" class="videos-body">
              <p v-if="videoState[rec.product.id]?.loading" class="study-muted"><span class="mini-spin"/>Buscando reseñas…</p>
              <template v-else-if="videoState[rec.product.id]?.data">
                <a v-for="video in videoState[rec.product.id]!.data!.videos" :key="video.id" class="video" :href="video.url" target="_blank" rel="noopener noreferrer">
                  <img v-if="video.thumbnail" :src="video.thumbnail" alt="" loading="lazy"/>
                  <span><b>{{ video.title }}</b><small>{{ video.channel }}</small></span>
                </a>
                <p class="study-muted videos-msg">
                  <template v-if="videoState[rec.product.id]!.data!.status !== 'found'">{{ videoState[rec.product.id]!.data!.message }} </template>
                  <a :href="videoState[rec.product.id]!.data!.search_url" target="_blank" rel="noopener noreferrer">Buscar en YouTube</a>
                </p>
              </template>
              <p v-else-if="videoState[rec.product.id]?.error" class="study-muted">{{ videoState[rec.product.id]!.error }}</p>

              <!-- El producto en otros sitios, encontrado por su foto -->
              <div class="web-block">
                <span class="web-title"><ion-icon :icon="globeOutline" aria-hidden="true"/>En la web, por su foto</span>
                <p v-if="webState[rec.product.id]?.loading" class="study-muted"><span class="mini-spin"/>Buscando la foto en la web…</p>
                <template v-else-if="webState[rec.product.id]?.data">
                  <a v-for="link in webState[rec.product.id]!.data!.links" :key="link.url" class="web-link" :href="link.url" target="_blank" rel="noopener noreferrer">
                    <b>{{ link.title }}</b><small>{{ link.domain }}</small>
                  </a>
                  <p class="study-muted videos-msg">
                    <template v-if="webState[rec.product.id]!.data!.status !== 'found'">{{ webState[rec.product.id]!.data!.message }} </template>
                    <a :href="webState[rec.product.id]!.data!.search_url" target="_blank" rel="noopener noreferrer">Buscar en Google</a>
                  </p>
                </template>
                <p v-else-if="webState[rec.product.id]?.error" class="study-muted">{{ webState[rec.product.id]!.error }}</p>
              </div>
            </div>
          </div>

          <div class="card-actions">
            <button v-if="rec.store.accepts_paypal" type="button" class="study-button pay" :disabled="rec.product.stock < 1" @click="$emit('buy', rec.product.id, plan.decision_id)">
              <ion-icon :icon="logoPaypal" aria-hidden="true"/>Comprar
            </button>
            <button type="button" class="study-button secondary-button" @click="$emit('open', rec.product.id)">Ver producto</button>
          </div>
        </article>
      </TransitionGroup>

      <!-- Seguir con el asistente: mismo resultado, ahora en conversación -->
      <button type="button" class="ai-chat" @click="openChat(plan.decision_id)">
        <span class="ai-chat-icon"><ion-icon :icon="chatbubblesOutline" aria-hidden="true"/></span>
        <span class="ai-chat-text"><b>¿Querés comparar o preguntar algo?</b><small>Seguí con el asistente</small></span>
        <span class="ai-chat-go">Abrir chat<ion-icon :icon="arrowForwardOutline" aria-hidden="true"/></span>
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import {
  sparkles, closeOutline, cubeOutline, logoPaypal, chatbubbleEllipsesOutline, checkmarkCircle, ribbonOutline,
  pricetagOutline, locationOutline, logoYoutube, chevronDownOutline, chatbubblesOutline, arrowForwardOutline, timeOutline,
  schoolOutline, globeOutline,
} from 'ionicons/icons'
import campusService, { type ProductWebLinks } from '@/services/campusService'
import VerifiedBadge from '@/components/marketplace/VerifiedBadge.vue'
import smartShoppingService, { type ProductVideos, type SmartPlan } from '@/services/smartShoppingService'
import { CheckoutError } from '@/services/paypalCheckoutService'

const props = defineProps<{ status: 'thinking' | 'done' | 'error'; plan: SmartPlan | null; error?: string }>()
defineEmits<{ dismiss: []; retry: []; open: [id: number]; buy: [productId: number, decisionId: number] }>()

// El chat con el asistente arranca con los resultados de esta búsqueda (sin repetirla).
const router = useRouter()
const openChat = (decisionId: number) => router.push({ path: '/asistente', query: { decision: String(decisionId) } })

// Etapas reales del trabajo (se muestran mientras responde el servidor).
const STAGES = ['Entendiendo lo que necesitás…', 'Buscando en comercios verificados…', 'Comparando opciones…']
const CONDITIONS: Record<string, string> = { nuevo: 'Nuevo', como_nuevo: 'Como nuevo', buen_estado: 'Buen estado', aceptable: 'Aceptable' }

const stage = ref(0)
const openVideos = ref<number | null>(null)
const videoState = reactive<Record<number, { loading: boolean; data?: ProductVideos; error?: string }>>({})
let timer: ReturnType<typeof setInterval> | null = null

const subtitle = computed(() => {
  if (props.status === 'thinking') return STAGES[stage.value]
  if (props.status === 'error') return 'No se pudo completar'
  return 'Productos de comercios verificados'
})

watch(() => props.status, (status) => {
  if (timer) clearInterval(timer)
  if (status !== 'thinking') return
  stage.value = 0
  timer = setInterval(() => { if (stage.value < STAGES.length - 1) stage.value++ }, 1300)
}, { immediate: true })
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

function matchLevel(p: number) {
  if (p >= 0.9) return { text: 'Muy alta coincidencia con tu búsqueda', tone: 'tone-high' }
  if (p >= 0.7) return { text: 'Alta coincidencia con tu búsqueda', tone: 'tone-good' }
  if (p >= 0.5) return { text: 'Coincidencia parcial', tone: 'tone-mid' }
  return { text: 'Coincidencia baja', tone: 'tone-low' }
}

const stockText = (n: number) => n < 1 ? 'Agotado' : n === 1 ? '1 disponible' : `${n} disponibles`
const conditionText = (c: string | null) => (c ? CONDITIONS[c] ?? null : null)

async function toggleVideos(productId: number) {
  openVideos.value = openVideos.value === productId ? null : productId
  if (openVideos.value === null) return
  void loadWeb(productId)
  if (videoState[productId]?.data || videoState[productId]?.loading) return
  videoState[productId] = { loading: true }
  try {
    videoState[productId] = { loading: false, data: await smartShoppingService.videos(productId) }
  } catch (e) {
    videoState[productId] = { loading: false, error: e instanceof CheckoutError ? e.message : 'No pudimos buscar reseñas.' }
  }
}

// Enlaces del producto en otros sitios (búsqueda por la foto, filtrada por la IA).
const webState = reactive<Record<number, { loading: boolean; data?: ProductWebLinks; error?: string }>>({})
async function loadWeb(productId: number) {
  if (webState[productId]?.data || webState[productId]?.loading) return
  webState[productId] = { loading: true }
  try {
    webState[productId] = { loading: false, data: await campusService.webLinks(productId) }
  } catch (e) {
    webState[productId] = { loading: false, error: e instanceof CheckoutError ? e.message : 'No pudimos buscar en la web.' }
  }
}
</script>

<style scoped>
.ai-search { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 16px; margin: 14px 0 22px; border-radius: 28px; background: var(--lau-accion-suave); animation: ai-in .4s cubic-bezier(.2, .8, .2, 1) both; }
.ai-search.is-thinking::before { content: ''; position: absolute; inset: -1.5px; border-radius: inherit; padding: 1.5px; background: linear-gradient(90deg, #8a2be2, #ff5c8a, #ffd23f, #8a2be2); background-size: 300% 100%; animation: glow 2s linear infinite;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; }
@keyframes glow { to { background-position: 300% 0; } }
@keyframes ai-in { from { opacity: 0; transform: translateY(10px); } }
.ai-head { display: flex; align-items: center; gap: 10px; }
.ai-icon { display: grid; place-items: center; flex-shrink: 0; width: 44px; height: 44px; border-radius: 50%; background: var(--lau-marca); color: #fff; font-size: 1.375rem; }
.is-thinking .ai-icon ion-icon { animation: twinkle 1.2s ease-in-out infinite; }
@keyframes twinkle { 50% { transform: scale(.8) rotate(12deg); opacity: .7; } }
.ai-title { flex: 1; min-width: 0; display: grid; gap: 1px; }
.ai-title b { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.25rem; line-height: 1.15; }
.ai-title span { font-size: 0.875rem; color: var(--lau-tinta-2); }
.is-thinking .ai-title span { color: var(--lau-accion); font-weight: 600; }
.ai-close { width: 44px; height: 44px; border-radius: 50%; border: 0; background: transparent; color: var(--lau-tinta-2); display: grid; place-items: center; font-size: 1.125rem; cursor: pointer; }
.ai-answer { display: grid; gap: 3px; }
.ai-answer b { font-size: 1.0625rem; }
.ai-answer p { margin: 0; font-size: 0.9375rem; color: var(--lau-tinta-2); line-height: 1.3; }
.ai-error { font-size: 0.9375rem; }

/* Esqueleto con brillo */
.ai-skeleton { display: grid; gap: 10px; }
.sk-line { display: block; height: 11px; border-radius: 99px; background: linear-gradient(90deg, var(--lau-superficie-2) 25%, color-mix(in srgb, var(--lau-superficie-2) 40%, var(--lau-superficie)) 50%, var(--lau-superficie-2) 75%); background-size: 200% 100%; animation: shimmer 1.3s linear infinite; }
.w30 { width: 30%; } .w45 { width: 45%; } .w50 { width: 50%; } .w70 { width: 70%; } .w80 { width: 80%; }
.sk-card { display: flex; gap: 12px; padding: 14px; border-radius: 18px; background: var(--lau-superficie); }
.sk-card span { flex: 1; display: grid; gap: 8px; align-content: center; }
.sk-thumb { width: 58px; height: 58px; border-radius: 14px; background: var(--lau-superficie-2); animation: shimmer 1.3s linear infinite; }
@keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

.ai-cards { display: grid; gap: 12px; }
.ai-card { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 16px; border-radius: 24px; background: var(--lau-superficie); }
.ai-card.top { background: linear-gradient(var(--lau-superficie), var(--lau-superficie)) padding-box, linear-gradient(var(--lau-marca), var(--lau-marca)) border-box; border: 2px solid transparent; margin-top: 8px; padding-top: 24px; }
.top-flag { position: absolute; top: -10px; left: 14px; display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; background: var(--lau-marca); color: #fff; font-size: 0.875rem; font-weight: 700; }
.card-main { display: flex; align-items: center; gap: 12px; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.thumb { width: 58px; height: 58px; border-radius: 14px; overflow: hidden; flex-shrink: 0; display: grid; place-items: center; background: var(--lau-superficie-2); color: var(--lau-tinta-3); font-size: 1.5rem; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; display: grid; gap: 3px; }
.info b { font-size: 1rem; line-height: 1.3; overflow-wrap: anywhere; }
.store { display: inline-flex; align-items: center; gap: 4px; font-size: 0.875rem; color: var(--lau-tinta-2); }
.price { font-size: 1.125rem; font-weight: 700; }
.price small { font-size: 0.875rem; color: var(--lau-tinta-2); font-weight: 600; }
.match-ring { position: relative; width: 54px; height: 54px; flex-shrink: 0; display: grid; place-items: center; }
.match-ring svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.match-ring circle { fill: none; stroke-width: 4; }
.match-ring-track { stroke: var(--lau-superficie-2); }
.match-ring-value { stroke: currentColor; stroke-linecap: round; stroke-dasharray: 100.53; stroke-dashoffset: calc(100.53 * (1 - var(--p))); animation: ring-fill 1.1s cubic-bezier(.2, .8, .2, 1) both; }
@keyframes ring-fill { from { stroke-dashoffset: 100.53; } }
.match-ring b { font-size: 0.9375rem; font-weight: 700; color: var(--lau-tinta); }
.match-ring b small { font-size: 0.75rem; }
.tone-high { color: var(--lau-util); } .tone-good { color: var(--lau-util); } .tone-mid { color: var(--lau-encuesta-texto); } .tone-low { color: var(--lau-tinta-3); }
.match-text { margin: 0; display: flex; align-items: center; gap: 7px; font-size: 0.9375rem; font-weight: 700; }
.match-text i { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

.why { display: grid; gap: 8px; padding: 12px 14px; border-radius: 16px; background: var(--lau-papel); }
.why-title { font-size: 0.875rem; font-weight: 700; color: var(--lau-accion); }
.why blockquote { margin: 0; display: flex; gap: 8px; align-items: flex-start; font-size: 0.9375rem; line-height: 1.3; }
.why blockquote ion-icon { flex-shrink: 0; margin-top: 2px; color: var(--lau-accion); font-size: 1rem; }
.why blockquote span { display: grid; gap: 2px; font-style: italic; }
.why blockquote small { font-style: normal; font-size: 0.875rem; color: var(--lau-tinta-3); }
.why ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
.why li { display: flex; gap: 7px; align-items: flex-start; font-size: 0.9375rem; line-height: 1.3; }
.why li ion-icon { flex-shrink: 0; margin-top: 2px; color: var(--lau-util); font-size: 1rem; }
.facts { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.facts li { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: var(--lau-papel); font-size: 0.875rem; font-weight: 600; color: var(--lau-tinta-2); }
.facts li.low { color: var(--lau-encuesta-texto); background: var(--lau-encuesta-suave); }
.desc { margin: 0; font-size: 0.9375rem; line-height: 1.3; color: var(--lau-tinta-2); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

.videos { border-top: 1px solid var(--lau-linea); padding-top: 10px; }
.videos-toggle { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 4px 0; border: 0; background: none; color: var(--lau-tinta); font: inherit; font-size: 0.9375rem; font-weight: 700; cursor: pointer; }
.videos-toggle > ion-icon:first-child { color: #ff0033; font-size: 1.125rem; }
.videos-toggle:focus { outline: none; }
.videos-toggle:focus-visible { outline: 2px solid var(--lau-accion); outline-offset: 2px; border-radius: 8px; }
.chev { margin-left: auto; transition: transform .25s ease; color: var(--lau-tinta-3); }
.chev.open { transform: rotate(180deg); }
.videos-body { display: grid; gap: 8px; padding-top: 8px; animation: ai-in .3s ease both; }
.video { display: flex; gap: 10px; align-items: center; padding: 6px; border-radius: 14px; background: var(--lau-papel); color: inherit; text-decoration: none; }
.video img { width: 96px; height: 54px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
.video span { display: grid; gap: 2px; min-width: 0; }
.video b { font-size: 0.9375rem; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.video small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.videos-msg a { color: var(--lau-accion); font-weight: 700; }
.facts li.campus { color: var(--lau-accion); background: var(--lau-accion-suave); }
.web-block { display: grid; gap: 6px; padding-top: 10px; margin-top: 4px; border-top: 1px dashed var(--lau-linea); }
.web-title { display: inline-flex; align-items: center; gap: 7px; font-size: 0.9375rem; font-weight: 700; }
.web-title ion-icon { color: var(--lau-accion); font-size: 1.0625rem; }
.web-link { display: grid; gap: 1px; padding: 8px 10px; border-radius: 12px; background: var(--lau-papel); color: inherit; text-decoration: none; }
.web-link b { font-size: 0.9375rem; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.web-link small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.mini-spin { display: inline-block; width: 12px; height: 12px; margin-right: 6px; border-radius: 50%; border: 2px solid var(--lau-superficie-2); border-top-color: var(--lau-accion); animation: spin .8s linear infinite; vertical-align: -2px; }
@keyframes spin { to { transform: rotate(360deg); } }
.card-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.card-actions .study-button { min-height: 44px; font-size: 0.9375rem; }
.card-actions .study-button:only-child { grid-column: 1 / -1; }
.pay { background: #ffc439; color: #003087; }

.card-enter-active { transition: opacity .5s ease, transform .5s cubic-bezier(.2, .8, .2, 1); transition-delay: calc(var(--i) * 110ms); }
.card-enter-from { opacity: 0; transform: translateY(14px); }
.ai-chat { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 14px; border-radius: 18px; border: 1px dashed color-mix(in srgb, var(--lau-accion) 45%, var(--lau-linea)); background: var(--lau-superficie); color: inherit; font: inherit; text-align: left; cursor: pointer; transition: transform .15s ease; }
.ai-chat:active { transform: scale(.98); }
.ai-chat-icon { width: 36px; height: 36px; border-radius: 12px; flex-shrink: 0; display: grid; place-items: center; background: var(--lau-accion-suave); color: var(--lau-accion); font-size: 1.1875rem; }
.ai-chat-text { flex: 1; min-width: 0; display: grid; gap: 1px; }
.ai-chat-text b { font-size: 0.9375rem; }
.ai-chat-text small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.ai-chat-go { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; padding: 8px 12px; border-radius: 999px; background: var(--lau-marca); color: #fff; font-size: 0.875rem; font-weight: 700; }
.swap-enter-active, .swap-leave-active { transition: opacity .2s ease, transform .2s ease; }
.swap-enter-from { opacity: 0; transform: translateY(5px); }
.swap-leave-to { opacity: 0; transform: translateY(-5px); }
@media (prefers-reduced-motion: reduce) {
  .ai-search, .ai-search.is-thinking::before, .sk-line, .sk-thumb, .match-ring-value, .is-thinking .ai-icon ion-icon, .mini-spin { animation: none !important; }
  .card-enter-active { transition: none; }
}
</style>
