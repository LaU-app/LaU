<template>
  <article ref="raiz" class="pedido" :class="`es-${order.status}`">
    <header>
      <router-link v-if="otra?.username" :to="`/tabs/perfil/${otra.username}`" :aria-label="`Ver el perfil de ${otra.name}`"><Retrato :user="otra" :lado="48" redondo /></router-link>
      <div><h2>{{ esCompra ? quienVende(order) : otra?.name ?? 'Estudiante' }}</h2><p>{{ esCompra ? 'Te lo vende' : 'Te lo compra' }} · <span class="pedido__codigo">{{ order.code }}</span></p></div>
      <strong class="pedido__total">{{ dinero(order.total) }}</strong>
    </header>

    <LineaPedido :order="order" />

    <ul class="pedido__cosas">
      <li v-for="item in order.items" :key="item.id">
        <component :is="item.product_id ? 'router-link' : 'span'" :to="item.product_id ? `/tabs/marketplace/product/${item.product_id}` : undefined">
          <span class="pedido__foto"><PiezaMercado id="caja" /><img v-if="item.image_url" :src="item.image_url" alt="" loading="lazy" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" /></span>
          <span class="pedido__nombre">{{ item.product_name }}</span><span class="pedido__cuantos">{{ item.quantity }} × {{ precio(item.unit_price) }}</span>
        </component>
      </li>
    </ul>

    <div v-if="order.status === 'pending'" class="pedido__encuentro">
      <ion-icon :icon="location" aria-hidden="true" />
      <p><strong>{{ order.meeting_point || 'Falta el lugar' }}</strong><span>{{ order.meeting_at ? cuando(order.meeting_at) : 'Sin hora todavía' }}</span></p>
      <button type="button" class="lau-boton" :disabled="ocupado" @click="$emit('encuentro', order)">{{ order.meeting_point && order.meeting_at ? 'Cambiar' : 'Acordar' }}</button>
    </div>
    <p v-if="order.note" class="pedido__nota">{{ order.note }}</p>
    <p v-if="order.status === 'cancelled'" class="pedido__motivo">{{ order.cancelled_by === yo ? 'Lo cancelaste vos' : `Lo canceló ${nombreCorto(otra?.name)}` }}{{ order.cancel_reason ? `: ${order.cancel_reason}` : '.' }}</p>

    <footer>
      <button v-if="!esCompra && order.status === 'pending'" type="button" class="lau-boton lau-boton--primario" :disabled="ocupado" @click="$emit('entregar', order)"><ion-icon :icon="checkmarkCircle" aria-hidden="true" />Ya lo entregué</button>
      <button type="button" class="lau-boton" :class="{ 'lau-boton--primario': esCompra && order.status === 'pending' }" @click="$emit('chat', order)"><ion-icon :icon="chatbubblesOutline" aria-hidden="true" />{{ !esCompra && order.status === 'pending' ? 'Chat' : `Escribirle a ${nombreCorto(otra?.name)}` }}</button>
      <button v-if="order.status === 'pending' && !pagado" type="button" class="lau-boton lau-boton--texto pedido__cancelar" :disabled="ocupado" @click="$emit('cancelar', order)">Cancelar</button>
      <span v-else-if="pagado" class="pedido__pagado"><ion-icon :icon="logoPaypal" aria-hidden="true" />Pagado en línea</span>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { chatbubblesOutline, checkmarkCircle, location, logoPaypal } from 'ionicons/icons'
import Retrato from '@/components/lau/Retrato.vue'
import LineaPedido from './LineaPedido.vue'
import PiezaMercado from './PiezaMercado.vue'
import { AuthService } from '@/services/auth'
import { cuando, dinero, nombreCorto, precio, quienVende } from '@/utils/mercado/textos'
import { estallar } from '@/utils/particulas'
import type { Order } from '@/types/marketplace'

const props = defineProps<{ order: Order; esCompra: boolean; ocupado: boolean }>()
defineEmits<{ (e: 'entregar' | 'cancelar' | 'chat' | 'encuentro', o: Order): void }>()
const raiz = ref<HTMLElement | null>(null)
const yo = AuthService.getUser()?.id
const otra = computed(() => (props.esCompra ? props.order.seller : props.order.buyer))
// Pagado en línea con PayPal: ya no se cancela como un apartado (requeriría un reembolso).
const pagado = computed(() => props.order.payment_status === 'paid')
watch(() => props.order.status, (s) => { if (s === 'delivered') estallar(raiz.value?.querySelector('.linea li:last-child .linea__punto'), { stickers: ['estrella', 'corazon', 'rayo', 'flor'] as never[], cantidad: 26 }) }, { flush: 'post' })
</script>

<style scoped>
.pedido { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0; padding: 18px; border-radius: 28px; background: var(--lau-superficie); }
.pedido header { display: flex; align-items: center; gap: 12px; } .pedido header > div { flex: 1; min-width: 0; }
.pedido h2 { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 1.125rem; } .pedido header p { margin: 1px 0 0; color: var(--lau-tinta-2); font-size: 0.875rem; } .pedido__codigo { font-variant-numeric: tabular-nums; white-space: nowrap; }
.pedido__total { flex: none; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.5rem; }
.pedido__cosas { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.pedido__cosas li > * { display: flex; align-items: center; gap: 12px; min-height: 52px; color: inherit; text-decoration: none; }
.pedido__foto { position: relative; display: grid; place-items: center; flex: none; width: 48px; height: 48px; border-radius: 13px; background: var(--lau-superficie-2); overflow: hidden; } .pedido__foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .pedido__foto .pieza-mercado { width: 66%; }
.pedido__nombre { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; flex: 1; min-width: 0; overflow: hidden; line-height: 1.28; overflow-wrap: anywhere; } .pedido__cuantos { flex: none; color: var(--lau-tinta-2); font-size: 0.9375rem; font-variant-numeric: tabular-nums; }
.pedido__encuentro { display: flex; align-items: center; gap: 10px; padding: 10px 10px 10px 14px; border-radius: 20px; background: var(--lau-superficie-2); } .pedido__encuentro > ion-icon { flex: none; font-size: 1.5rem; color: var(--lau-accion); } .pedido__encuentro p { display: grid; flex: 1; min-width: 0; margin: 0; line-height: 1.3; } .pedido__encuentro strong { overflow-wrap: anywhere; } .pedido__encuentro span { color: var(--lau-tinta-2); font-size: 0.9375rem; } .pedido__encuentro .lau-boton { flex: none; background: var(--lau-superficie); }
.pedido__nota { justify-self: start; max-width: 100%; margin: 0; padding: 9px 14px; border-radius: 18px 18px 18px 5px; background: var(--lau-accion-suave); color: var(--lau-tinta); overflow-wrap: anywhere; } .pedido__motivo { margin: 0; color: var(--lau-tinta-2); overflow-wrap: anywhere; }
.pedido footer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .pedido__cancelar { margin-left: auto; color: var(--lau-peligro); } .pedido__pagado { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; color: var(--lau-util); font-weight: 650; font-size: 0.9375rem; }
@media (max-width: 374px) { .pedido { padding: 14px; } .pedido__total { font-size: 1.25rem; } }
</style>
