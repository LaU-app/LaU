<template>
  <div class="filtros">
    <fieldset>
      <legend>Orden</legend>
      <div v-marca:blanca class="orden" role="group" aria-label="Orden">
        <button v-for="o in ORDENES" :key="o.id" type="button" :aria-pressed="modelo.orden === o.id" @click="cambiar({ orden: o.id })">{{ o.texto }}</button>
      </div>
    </fieldset>

    <fieldset>
      <legend>Precio <output>{{ rango }}</output></legend>
      <!-- Las barras son cuántas cosas hay en cada tramo; las dos perillas dejan adentro lo que querés pagar -->
      <div class="precio">
        <div class="barras" aria-hidden="true"><i v-for="(b, i) in barras" :key="i" :class="{ adentro: i >= desde && i < hasta }" :style="{ '--alto': b }" /></div>
        <div class="riel" :style="{ '--a': desde / TOPE, '--b': hasta / TOPE }">
          <input type="range" min="0" :max="TOPE" step="1" :value="desde" aria-label="Precio mínimo" :aria-valuetext="`$${PASOS[desde]}`" @input="mover($event, 0)" />
          <input type="range" min="0" :max="TOPE" step="1" :value="hasta" aria-label="Precio máximo" :aria-valuetext="hasta === TOPE ? 'Sin tope' : `$${PASOS[hasta]}`" @input="mover($event, 1)" />
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend>Estado</legend>
      <div class="opciones">
        <button v-for="(texto, id) in ESTADOS" :key="id" type="button" class="lau-chip" :aria-pressed="modelo.estados.includes(id)" @click="estado(id)">{{ texto }}<small v-if="facetas">{{ facetas.conditions?.[id] ?? 0 }}</small></button>
      </div>
    </fieldset>

    <label class="campus"><span>Campus de entrega</span>
      <select class="lau-entrada" :value="modelo.campus ?? ''" @change="cambiar({ campus: Number(($event.target as HTMLSelectElement).value) || null })">
        <option value="">Todos los campus</option>
        <option v-for="c in campus" :key="c.id" :value="c.id">{{ campusLabel(c) }}{{ c.id === miCampus ? ' · el tuyo' : '' }}{{ facetas ? ` (${facetas.campuses?.[c.id] ?? 0})` : '' }}</option>
      </select>
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { campusLabel, type Campus } from '@/services/campusService'
import { ESTADOS } from '@/utils/mercado/textos'
import type { Filtros } from '@/utils/mercado/filtros'
import { ORDENES, PASOS, rangoDe } from '@/utils/mercado/filtros'
import type { ProductCondition, ProductFacets } from '@/types/marketplace'

const props = defineProps<{ modelo: Filtros; facetas: ProductFacets | null; campus: Campus[]; miCampus: number | null }>()
const emit = defineEmits<{ (e: 'cambiar', filtros: Partial<Filtros>): void }>()
const cambiar = (f: Partial<Filtros>) => emit('cambiar', f)
const TOPE = PASOS.length
const desde = computed(() => Math.max(0, PASOS.indexOf(props.modelo.min ?? 0)))
const hasta = computed(() => (props.modelo.max === null ? TOPE : PASOS.indexOf(props.modelo.max)))
const rango = computed(() => rangoDe(props.modelo) || 'cualquiera')
const barras = computed(() => {
  const n = PASOS.map((_, i) => props.facetas?.price?.bars?.[i]?.count ?? 0), techo = Math.max(1, ...n)
  return n.map((x) => (x ? 0.14 + (x / techo) * 0.86 : 0.05))
})
/** Las perillas se empujan: nunca se cruzan ni quedan juntas */
function mover(e: Event, cual: 0 | 1) {
  const input = e.target as HTMLInputElement
  let v = Number(input.value)
  if (cual === 0) { v = Math.min(v, hasta.value - 1); cambiar({ min: PASOS[v] || null }) }
  else { v = Math.max(v, desde.value + 1); cambiar({ max: v === TOPE ? null : PASOS[v] }) }
  input.value = String(v)
}
function estado(id: ProductCondition) {
  const e = props.modelo.estados
  cambiar({ estados: e.includes(id) ? e.filter((x) => x !== id) : [...e, id] })
}
</script>

<style scoped>
.filtros { display: grid; gap: 22px; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend, .campus > span { display: flex; justify-content: space-between; width: 100%; margin-bottom: 10px; padding: 0; font-family: var(--lau-titular); font-weight: 650; font-size: 1.0625rem; }
legend output { color: var(--lau-tinta-2); font-family: var(--lau-texto); font-weight: 500; font-size: 0.9375rem; }
.orden { position: relative; display: flex; padding: 5px; border-radius: 999px; background: var(--lau-superficie-2); }
.orden button { flex: 1; min-height: 44px; padding: 0 8px; border: 0; border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; cursor: pointer; }
.orden button[aria-pressed='true'] { color: var(--lau-tinta); }
.barras { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 3px; align-items: end; height: 58px; padding-inline: 12px; }
.barras i { height: 100%; border-radius: 5px 5px 0 0; background: var(--lau-linea); transform: scaleY(var(--alto)); transform-origin: 50% 100%; transition: transform 420ms var(--lau-asiento), background-color 180ms ease; }
.barras i.adentro { background: var(--lau-marca); }
.riel { position: relative; height: 44px; margin-top: -21px; }
.riel::before, .riel::after { content: ''; position: absolute; top: 20px; height: 4px; border-radius: 2px; } .riel::before { inset-inline: 12px; background: var(--lau-linea); }
.riel::after { left: calc(12px + (100% - 24px) * var(--a)); right: calc(12px + (100% - 24px) * (1 - var(--b))); background: var(--lau-marca); }
.riel input { position: absolute; z-index: 1; inset: 0; width: 100%; height: 44px; margin: 0; background: none; pointer-events: none; -webkit-appearance: none; appearance: none; }
.riel input::-webkit-slider-thumb { width: 26px; height: 26px; border: 3px solid #fff; border-radius: 50%; background: var(--lau-marca); box-shadow: 0 2px 8px rgba(11, 6, 28, 0.34); pointer-events: auto; cursor: grab; -webkit-appearance: none; appearance: none; transition: transform var(--lau-t-toque) var(--lau-curva); }
.riel input:focus-visible { outline: none; } .riel input:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 3px var(--lau-superficie), 0 0 0 6px var(--lau-accion); } .riel input:focus-visible::-moz-range-thumb { box-shadow: 0 0 0 3px var(--lau-superficie), 0 0 0 6px var(--lau-accion); }
.riel input::-webkit-slider-thumb:active { transform: scale(1.22); cursor: grabbing; }
.riel input::-moz-range-thumb { width: 21px; height: 21px; border: 3px solid #fff; border-radius: 50%; background: var(--lau-marca); pointer-events: auto; }
.opciones { display: flex; flex-wrap: wrap; gap: 8px; }
.opciones small { font-size: 0.875rem; font-variant-numeric: tabular-nums; opacity: 0.8; }
.campus { display: block; min-width: 0; } .campus select { text-overflow: ellipsis; }
</style>
