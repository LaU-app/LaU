<template>
  <div v-if="loading" class="puestos" aria-hidden="true"><i v-for="n in 5" :key="n" class="lau-esqueleto" /></div>
  <div v-else-if="categorias.length" v-marca:pastilla class="puestos" role="group" aria-label="Categorías" :style="{ '--puesto': actual.color }">
    <button v-for="c in opciones" :key="c.id" type="button" :aria-pressed="selected === c.slug" :style="{ '--tinta-puesto': c.puesto.tinta }" @click="elegir($event, c.slug)">
      <PiezaMercado :id="c.puesto.pieza" /><span>{{ c.name }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PiezaMercado from './PiezaMercado.vue'
import marketplaceService from '@/services/marketplaceService'
import { TODO, puestoDe } from '@/utils/mercado/piezas'
import { animar } from '@/utils/movimiento'
import type { ProductCategory } from '@/types/marketplace'

const props = defineProps<{ selected: string | null }>()
const emit = defineEmits<{ (e: 'update:selected', slug: string | null): void; (e: 'lista', categorias: ProductCategory[]): void }>()
const categorias = ref<ProductCategory[]>([])
const loading = ref(true)
const opciones = computed(() => [{ id: 0, slug: null as string | null, name: 'Todo', puesto: TODO }, ...categorias.value.map((c) => ({ id: c.id, slug: c.slug as string | null, name: c.name, puesto: puestoDe(c) }))])
const actual = computed(() => opciones.value.find((o) => o.slug === props.selected)?.puesto ?? TODO)

function elegir(e: Event, slug: string | null) {
  const svg = (e.currentTarget as HTMLElement).querySelector('svg')
  if (svg) animar(svg, [{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-14deg) scale(1.14)', offset: 0.35 }, { transform: 'translateY(2px) rotate(5deg) scale(0.96)', offset: 0.72 }, { transform: 'none' }], { duration: 520 })
  emit('update:selected', props.selected === slug ? null : slug)
}
onMounted(async () => {
  try {
    const lista = await marketplaceService.categories()
    categorias.value = Array.isArray(lista) ? lista : []
    emit('lista', categorias.value)
  } catch { /* Sin categorías el catálogo se sigue pudiendo usar */ } finally { loading.value = false }
})
</script>

<style scoped>
.puestos { position: relative; display: flex; gap: 4px; margin-inline: calc(var(--orilla) * -1); padding: 14px var(--orilla) 6px; overflow-x: auto; scrollbar-width: none; }
.puestos::-webkit-scrollbar { display: none; }
.puestos > .lau-esqueleto { flex: 0 0 80px; height: 92px; border-radius: 22px; }
.puestos button { position: relative; z-index: 1; display: grid; justify-items: center; gap: 6px; flex: 0 0 auto; min-width: 82px; padding: 12px 10px 10px; border: 0; border-radius: 22px; background: none; color: var(--lau-tinta-2); font-weight: 650; font-size: 0.9375rem; line-height: 1.2; cursor: pointer; transition: color 180ms ease; -webkit-tap-highlight-color: transparent; }
.puestos svg { width: 48px; transition: scale 320ms var(--lau-asiento), rotate 320ms var(--lau-asiento); }
.puestos button:nth-child(odd) svg { rotate: -5deg; } .puestos button:nth-child(even) svg { rotate: 5deg; }
/* Lo elegido se asoma por arriba de su placa */
.puestos button[aria-pressed='true'] { color: var(--tinta-puesto); }
.puestos button[aria-pressed='true'] svg { scale: 1.22; translate: 0 -7px; }
.puestos :deep(.marca-viva) { border-radius: 22px; background: var(--puesto); box-shadow: none; }
@media (hover: hover) { .puestos button:hover svg { scale: 1.12; rotate: 0deg; } }
@media (min-width: 1100px) { .puestos { flex-wrap: wrap; margin-inline: 0; padding-inline: 0; overflow: visible; } .puestos button { min-width: 92px; } .puestos svg { width: 54px; } }
</style>
