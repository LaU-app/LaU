<template>
  <section v-if="items.length" class="tira" :aria-labelledby="uid">
    <header><h2 :id="uid">{{ titulo }}</h2><slot name="accion" /></header>
    <ul>
      <li v-for="p in items" :key="p.id" v-asoma="{ desde: 'translateX(46px) scale(0.94)' }" :data-caja="`tira-${uid}-${p.id}`">
        <a :href="`/tabs/marketplace/product/${p.id}`" @click.prevent="abrir($event, p.id)">
          <span class="tira__foto"><img v-if="p.image && !rotas.has(p.id)" :src="p.image" alt="" loading="lazy" @error="rotas.add(p.id)" /><PiezaMercado v-else id="caja" /><PrecioPapel :valor="p.price" :giro="giroDe(p.id)" tamano="chico" /></span>
          <span class="tira__nombre">{{ p.name }}</span>
        </a>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import PiezaMercado from './PiezaMercado.vue'
import PrecioPapel from './PrecioPapel.vue'
import { recordarCaja } from '@/utils/movimiento'
import { giroDe } from '@/utils/mercado/textos'
import type { Visto } from '@/utils/mercado/vistos'
import type { Product } from '@/types/marketplace'

const props = defineProps<{ titulo: string; productos: (Product | Visto)[] }>()
const uid = `tira${Math.random().toString(36).slice(2, 7)}`
const rotas = reactive(new Set<number>())
const router = useRouter()
const items = computed(() => props.productos.map((p) => ({ id: p.id, name: p.name, price: p.price, image: 'image' in p ? p.image : p.images?.[0]?.url ?? null })))
function abrir(e: Event, id: number) {
  recordarCaja((e.currentTarget as HTMLElement).parentElement, `tira-${uid}-${id}`)
  router.push(`/tabs/marketplace/product/${id}`)
}
</script>

<style scoped>
.tira { min-width: 0; }
.tira header { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; }
.tira h2 { font-size: 1.25rem; }
.tira ul { display: flex; gap: 14px; margin: 0 calc(var(--orilla) * -1); padding: 6px var(--orilla) 10px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding-inline: var(--orilla); list-style: none; }
.tira ul::-webkit-scrollbar { display: none; }
.tira li { flex: 0 0 132px; scroll-snap-align: start; }
.tira a { display: grid; gap: 14px; color: inherit; text-decoration: none; border-radius: 18px; }
.tira__foto { position: relative; display: grid; place-items: center; aspect-ratio: 1; border-radius: 18px; background: var(--lau-superficie-2); }
.tira__foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.tira__foto .pieza-mercado { width: 52%; }
.tira__foto .papelito { position: absolute; left: -4px; bottom: -8px; }
.tira__nombre { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-weight: 600; font-size: 0.9375rem; line-height: 1.28; }
@media (min-width: 768px) { .tira li { flex-basis: 152px; } }
</style>
