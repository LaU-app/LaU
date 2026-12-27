<template>
  <div class="agent-cards">
    <template v-for="(card, ci) in cards" :key="ci">
      <!-- Compra preparada por el agente: el estudiante confirma y paga en PayPal -->
      <article v-if="card.type === 'purchase'" class="a-card purchase">
        <span class="p-flag"><ion-icon :icon="bagCheckOutline" aria-hidden="true"/>Compra lista para confirmar</span>
        <button type="button" class="row" @click="$emit('open', card.product.id)">
          <span class="thumb"><img v-if="card.product.image_url" :src="card.product.image_url" :alt="card.product.name"/><ion-icon v-else :icon="cubeOutline" aria-hidden="true"/></span>
          <span class="info">
            <b>{{ card.product.name }}</b>
            <span class="store">{{ card.store.name }}<VerifiedBadge compact :paypal="card.store.accepts_paypal"/></span>
            <span class="qty">{{ card.quantity }} × ${{ card.product.price }}</span>
          </span>
          <span class="total"><small>Total</small>${{ card.total }}</span>
        </button>
        <button type="button" class="study-button pay" @click="$emit('buy', card.product.id, card.decision_id, card.quantity)">
          <ion-icon :icon="logoPaypal" aria-hidden="true"/>Confirmar y pagar
        </button>
      </article>

      <!-- Productos reales de comercios verificados -->
      <div v-else-if="card.type === 'products'" class="product-list">
        <article v-for="item in card.items" :key="item.product.id" class="a-card" :class="{ top: item.recommended }">
          <button type="button" class="row" @click="$emit('open', item.product.id)">
            <span class="thumb"><img v-if="item.product.image_url" :src="item.product.image_url" :alt="item.product.name"/><ion-icon v-else :icon="cubeOutline" aria-hidden="true"/></span>
            <span class="info">
              <b>{{ item.product.name }}</b>
              <span class="store">{{ item.store.name }}<VerifiedBadge compact :paypal="item.store.accepts_paypal"/></span>
              <span class="price">${{ item.product.price }} <small>{{ stockText(item.product.stock) }}</small></span>
              <span v-if="item.product.campus" class="campus"><ion-icon :icon="schoolOutline" aria-hidden="true"/>Se entrega en {{ item.product.campus }}</span>
            </span>
            <span v-if="item.match_probability !== null" class="match" :class="tone(item.match_probability)">
              {{ Math.round(item.match_probability * 100) }}<small>%</small>
            </span>
          </button>
          <p v-if="item.highlight" class="quote"><ion-icon :icon="chatbubbleEllipsesOutline" aria-hidden="true"/>«{{ item.highlight }}»</p>
          <div class="actions">
            <button v-if="item.store.accepts_paypal" type="button" class="mini pay" :disabled="item.product.stock < 1" @click="$emit('buy', item.product.id, card.decision_id, 1)">
              <ion-icon :icon="logoPaypal" aria-hidden="true"/>Comprar
            </button>
            <button type="button" class="mini" @click="$emit('open', item.product.id)">Ver producto</button>
          </div>
        </article>
      </div>

      <!-- El producto en otros sitios, encontrado por su foto -->
      <article v-else-if="card.type === 'links'" class="a-card videos">
        <span class="v-title web"><ion-icon :icon="globeOutline" aria-hidden="true"/>{{ card.product.name }} en la web</span>
        <a v-for="link in card.links" :key="link.url" class="video web-link" :href="link.url" target="_blank" rel="noopener noreferrer">
          <span><b>{{ link.title }}</b><small>{{ link.domain }}</small></span>
        </a>
        <p class="study-muted">
          <template v-if="card.status !== 'found'">{{ card.message }} </template>
          <a :href="card.search_url" target="_blank" rel="noopener noreferrer">Buscar en Google</a>
        </p>
      </article>

      <!-- Reseñas y videos que encontró el agente -->
      <article v-else-if="card.type === 'videos'" class="a-card videos">
        <span class="v-title"><ion-icon :icon="logoYoutube" aria-hidden="true"/>Reseñas de {{ card.product.name }}</span>
        <a v-for="video in card.videos" :key="video.id" class="video" :href="video.url" target="_blank" rel="noopener noreferrer">
          <img v-if="video.thumbnail" :src="video.thumbnail" alt="" loading="lazy"/>
          <span><b>{{ video.title }}</b><small>{{ video.channel }}</small></span>
        </a>
        <p class="study-muted">
          <template v-if="card.status !== 'found'">{{ card.message }} </template>
          <a :href="card.search_url" target="_blank" rel="noopener noreferrer">Buscar en YouTube</a>
        </p>
      </article>
    </template>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { bagCheckOutline, cubeOutline, logoPaypal, chatbubbleEllipsesOutline, logoYoutube, globeOutline, schoolOutline } from 'ionicons/icons'
import VerifiedBadge from '@/components/marketplace/VerifiedBadge.vue'
import type { AgentCard } from '@/services/agentService'

defineProps<{ cards: AgentCard[] }>()
defineEmits<{ open: [id: number]; buy: [productId: number, decisionId: number | null, quantity: number] }>()

const stockText = (n: number) => n < 1 ? 'Agotado' : n === 1 ? '· 1 disponible' : `· ${n} disponibles`
const tone = (p: number) => p >= 0.9 ? 'tone-high' : p >= 0.7 ? 'tone-good' : p >= 0.5 ? 'tone-mid' : 'tone-low'
</script>

<style scoped>
.agent-cards { display: grid; gap: 10px; }
.product-list { display: grid; gap: 8px; }
.a-card { display: grid; gap: 10px; padding: 12px; border-radius: 18px; background: var(--lau-superficie); border: 1px solid var(--lau-linea); animation: card-in .35s cubic-bezier(.2, .8, .2, 1) both; }
.a-card.top { background: linear-gradient(var(--lau-superficie), var(--lau-superficie)) padding-box, linear-gradient(var(--lau-marca), var(--lau-marca)) border-box; border: 1.5px solid transparent; }
@keyframes card-in { from { opacity: 0; transform: translateY(8px); } }
.row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.thumb { width: 48px; height: 48px; border-radius: 12px; overflow: hidden; flex-shrink: 0; display: grid; place-items: center; background: var(--lau-superficie-2); color: var(--lau-tinta-3); font-size: 1.25rem; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; display: grid; gap: 2px; }
.info b { font-size: 0.9375rem; line-height: 1.3; overflow-wrap: anywhere; }
.store { display: inline-flex; align-items: center; gap: 4px; font-size: 0.875rem; color: var(--lau-tinta-2); }
.price { font-size: 1rem; font-weight: 700; }
.price small, .qty { font-size: 0.875rem; font-weight: 600; color: var(--lau-tinta-2); }
.match { flex-shrink: 0; min-width: 50px; height: 30px; padding: 0 10px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; font-size: 0.9375rem; font-weight: 700; background: var(--lau-papel); }
.match small { font-size: 0.75rem; }
.tone-high { color: var(--lau-util); } .tone-good { color: var(--lau-util); } .tone-mid { color: var(--lau-encuesta-texto); } .tone-low { color: var(--lau-tinta-3); }
.quote { display: flex; gap: 6px; align-items: flex-start; margin: 0; font-size: 0.9375rem; line-height: 1.3; font-style: italic; color: var(--lau-tinta-2); }
.quote ion-icon { flex-shrink: 0; margin-top: 2px; color: var(--lau-accion); }
.actions { display: flex; gap: 8px; }
.mini { flex: 1; min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border-radius: 999px; border: 1px solid var(--lau-linea); background: var(--lau-papel); color: var(--lau-tinta); font: inherit; font-size: 0.9375rem; font-weight: 700; cursor: pointer; }
.mini:disabled { opacity: .5; cursor: default; }
.pay { background: #ffc439; border-color: #ffc439; color: #003087; }
.purchase { border: 1.5px solid #ffc439; }
.p-flag { display: inline-flex; align-items: center; gap: 6px; font-size: 0.875rem; font-weight: 700; color: var(--lau-tinta); }
.p-flag ion-icon { color: var(--lau-util); font-size: 1rem; }
.total { display: grid; justify-items: end; font-size: 1.125rem; font-weight: 700; }
.total small { font-size: 0.875rem; font-weight: 600; color: var(--lau-tinta-2); }
.purchase .study-button { min-height: 46px; }
.videos { gap: 8px; }
.v-title { display: inline-flex; align-items: center; gap: 6px; font-size: 0.9375rem; font-weight: 700; }
.v-title ion-icon { color: #ff0033; font-size: 1.125rem; }
.video { display: flex; gap: 10px; align-items: center; padding: 6px; border-radius: 12px; background: var(--lau-papel); color: inherit; text-decoration: none; }
.video img { width: 88px; height: 50px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
.video span { display: grid; gap: 2px; min-width: 0; }
.video b { font-size: 0.9375rem; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.video small { font-size: 0.875rem; color: var(--lau-tinta-2); }
.videos a:not(.video) { color: var(--lau-accion); font-weight: 700; }
.v-title.web ion-icon { color: var(--lau-accion); }
.web-link { padding: 8px 10px; }
.campus { display: inline-flex; align-items: center; gap: 4px; font-size: 0.875rem; font-weight: 700; color: var(--lau-accion); }
@media (prefers-reduced-motion: reduce) { .a-card { animation: none; } }
</style>
