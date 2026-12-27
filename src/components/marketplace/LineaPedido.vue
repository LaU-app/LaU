<template>
  <!-- Tres paradas: apartado, encuentro y entregado. Lo cancelado se corta donde quedó. -->
  <ol class="linea" :class="`es-${order.status}`" aria-label="Cómo va">
    <li v-for="(p, i) in pasos" :key="p.id" :class="{ hecho: i < llego, ahora: i === llego - 1 }" :aria-current="i === llego - 1 ? 'step' : undefined">
      <span class="linea__punto" aria-hidden="true"><PiezaMercado :id="p.pieza" /></span><strong>{{ p.texto }}</strong><small>{{ p.detalle }}</small>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PiezaMercado from './PiezaMercado.vue'
import { cuando, fechaCorta } from '@/utils/mercado/textos'
import type { Order } from '@/types/marketplace'

const props = defineProps<{ order: Order }>()
const pasos = computed(() => {
  const o = props.order
  const primero = { id: 'apartado', pieza: 'recibo', texto: o.payment_status === 'paid' ? 'Pagado' : 'Apartado', detalle: fechaCorta(o.created_at) }
  if (o.status === 'cancelled') return [primero, { id: 'cancelado', pieza: 'caja', texto: 'Cancelado', detalle: fechaCorta(o.cancelled_at) }]
  return [primero, { id: 'encuentro', pieza: 'ojos', texto: 'Encuentro', detalle: o.status === 'delivered' ? 'Listo' : o.meeting_at ? cuando(o.meeting_at) : 'Por acordar' }, { id: 'entregado', pieza: 'bolsa', texto: 'Entregado', detalle: o.delivered_at ? fechaCorta(o.delivered_at) : '' }]
})
const llego = computed(() => (props.order.status === 'pending' ? (props.order.meeting_at && props.order.meeting_point ? 2 : 1) : pasos.value.length))
</script>

<style scoped>
.linea { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); margin: 0; padding: 0; list-style: none; --color: var(--lau-marca); }
.es-delivered { --color: #0b7a48; } .es-cancelled { --color: var(--lau-tinta-3); }
.linea li { position: relative; display: grid; justify-items: center; align-content: start; gap: 1px; text-align: center; color: var(--lau-tinta-2); }
/* El tramo que llega a cada parada se llena cuando se alcanza */
.linea li + li::before, .linea li + li::after { content: ''; position: absolute; right: 50%; top: 20px; width: 100%; height: 6px; background: var(--lau-superficie-2); }
.linea li + li::after { background: var(--color); transform: scaleX(0); transform-origin: 0 50%; transition: transform 700ms var(--lau-desliza); } .linea li.hecho + li.hecho::after { transform: none; }
.linea__punto { position: relative; z-index: 1; display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 5px; border-radius: 50%; background: var(--lau-superficie-2); transition: background-color 300ms ease 300ms; }
.linea__punto .pieza-mercado { width: 30px; filter: grayscale(1) opacity(0.5); transition: filter 300ms ease 300ms; }
.linea .hecho { color: var(--lau-tinta); } .hecho .linea__punto { background: var(--color); } .hecho .linea__punto .pieza-mercado { filter: none; }
.ahora .linea__punto .pieza-mercado { width: 44px; margin: -14px 0 0; rotate: -8deg; }
.es-pending .ahora .linea__punto::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 3px solid var(--color); animation: linea-late 2s ease-out infinite; }
@keyframes linea-late { from { transform: scale(1); opacity: 0.8; } to { transform: scale(1.55); opacity: 0; } }
.linea strong { font-family: var(--lau-titular); font-weight: 650; font-size: 1rem; line-height: 1.2; } .linea small { padding-inline: 4px; color: var(--lau-tinta-2); font-size: 0.875rem; line-height: 1.25; }
@media (prefers-reduced-motion: reduce) { .es-pending .ahora .linea__punto::after { animation: none; opacity: 0; } .linea li + li::after { transition: none; } }
</style>
