<template>
  <!-- Lo entregado por semana. Una sola serie: un color, sin leyenda; el valor aparece al tocar o enfocar una barra. -->
  <section class="semanas" aria-labelledby="semanas-titulo">
    <header><h2 id="semanas-titulo">Entregado por semana</h2><p aria-hidden="true"><strong>{{ dinero(mirada.total) }}</strong>{{ rotulo(mirada, elegida) }}</p></header>
    <template v-if="hay">
      <div class="semanas__barras" @pointerleave="elegida = semanas.length - 1">
        <button v-for="(s, i) in semanas" :key="s.week" type="button" :class="{ mirada: i === elegida }" :aria-label="`${rotulo(s, i)}: ${dinero(s.total)}, ${cuantos(s.orders, 'entrega', 'entregas')}`" @pointerenter="elegida = i" @focus="elegida = i" @click="elegida = i">
          <i :style="{ '--alto': s.total / techo, '--i': i }" />
        </button>
      </div>
      <div class="semanas__eje" aria-hidden="true"><span>{{ fecha(semanas[0].week) }}</span><span>Esta semana</span></div>
    </template>
    <p v-else class="semanas__nada">Cuando entregués algo, la primera barra crece acá.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { cuantos, dinero } from '@/utils/mercado/textos'
import type { WeekSales } from '@/types/marketplace'

const props = defineProps<{ semanas: WeekSales[] }>()
const elegida = ref(props.semanas.length - 1)
watch(() => props.semanas.length, (n) => { elegida.value = n - 1 })
const techo = computed(() => Math.max(1, ...props.semanas.map((s) => s.total)))
const hay = computed(() => props.semanas.some((s) => s.total > 0))
const mirada = computed(() => props.semanas[elegida.value] ?? { week: '', total: 0, orders: 0 })
/** La semana viene como fecha sin hora: se arma en la hora local para que no se corra un día */
const fecha = (dia: string) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-SV', { day: 'numeric', month: 'short' }) }
const rotulo = (s: WeekSales, i: number) => (i === props.semanas.length - 1 ? 'esta semana' : `semana del ${fecha(s.week)}`)
</script>

<style scoped>
.semanas { min-width: 0; padding: 20px; border-radius: 28px; background: var(--lau-superficie); }
.semanas header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 16px; } .semanas h2 { font-size: 1.25rem; }
.semanas header p { display: flex; align-items: baseline; gap: 8px; margin: 0; color: var(--lau-tinta-2); } .semanas header strong { color: var(--lau-tinta); font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.375rem; }
.semanas__barras { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); height: 132px; margin-top: 14px; border-bottom: 1px solid var(--lau-linea); }
/* Se toca toda la columna, no solo la barra */
.semanas__barras button { display: flex; align-items: flex-end; justify-content: center; padding: 0 4px; border: 0; background: none; cursor: pointer; }
.semanas__barras i { width: 100%; max-width: 34px; height: max(3px, calc(var(--alto) * 100%)); border-radius: 6px 6px 0 0; background: var(--lau-accion); opacity: 0.42; transform-origin: 50% 100%; transition: opacity 160ms ease; animation: semana-crece 620ms var(--lau-asiento) calc(var(--i) * 55ms) backwards; }
.semanas__barras .mirada i { opacity: 1; }
@keyframes semana-crece { from { transform: scaleY(0); } }
.semanas__eje { display: flex; justify-content: space-between; margin-top: 6px; color: var(--lau-tinta-2); font-size: 0.875rem; } .semanas__nada { margin: 10px 0 0; color: var(--lau-tinta-2); }
@media (prefers-reduced-motion: reduce) { .semanas__barras i { animation: none; } }
</style>
