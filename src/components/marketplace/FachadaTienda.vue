<template>
  <!-- El puesto: toldo, letrero colgado con el logo, quien atiende detrás del mostrador -->
  <header class="fachada" :style="{ '--pared': pared, '--tinta': tinta }">
    <ToldoMercado :color="color" :n="esMovil ? 11 : 19" />
    <div class="fachada__pared">
      <button type="button" class="letrero" tabindex="-1" aria-hidden="true" @click="mecer"><i /><i /><span><img v-if="store?.logo_url && !fallo" :src="store.logo_url" alt="" @error="fallo = true" /><PiezaMercado v-else :id="puesto.pieza" /></span></button>
      <component :is="persona?.username ? 'router-link' : 'span'" ref="quien" class="fachada__quien" :to="persona?.username ? `/tabs/perfil/${persona.username}` : undefined" :aria-label="`Ver el perfil de ${persona?.name}`"><RetratoFicha :persona="persona ?? undefined" amplio /></component>
      <span class="fachada__atiende" aria-hidden="true">Atiende {{ nombreCorto(persona?.name) }}</span>
    </div>
    <div class="fachada__mostrador" aria-hidden="true" />
    <div class="fachada__texto">
      <h1>{{ store?.name ?? `El puesto de ${nombreCorto(persona?.name)}` }}</h1>
      <VerifiedBadge v-if="store?.is_verified" :paypal="store.accepts_paypal" />
      <slot />
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import PiezaMercado from './PiezaMercado.vue'
import ToldoMercado from './ToldoMercado.vue'
import VerifiedBadge from './VerifiedBadge.vue'
import { puestoDe } from '@/utils/mercado/piezas'
import { nombreCorto } from '@/utils/mercado/textos'
import { animar, saltar } from '@/utils/movimiento'
import { TAPAS } from '@/utils/rincon'
import { useTamano } from '@/utils/useTamano'
import type { MarketplaceUser, Store } from '@/types/marketplace'

const props = defineProps<{ store?: Store | null; persona?: MarketplaceUser | null }>()
const { esMovil } = useTamano()
const fallo = ref(false)
const quien = ref<{ $el?: HTMLElement } | HTMLElement | null>(null)
const puesto = computed(() => puestoDe(props.store?.category))
/** La tapa que la persona eligió en su rincón manda; si no decoró, el color de lo que vende */
const tapa = computed(() => { const t = props.persona?.rincon?.tapa; return t && t in TAPAS ? TAPAS[t as keyof typeof TAPAS].color : null })
const color = computed(() => tapa.value ?? puesto.value.color)
const pared = computed(() => `color-mix(in srgb, ${color.value} 26%, #fffdf5)`)
const tinta = '#172033'
function mecer(e: Event) {
  animar(e.currentTarget as Element, [14, -10, 6, -3.5, 1.5, 0].map((g) => ({ rotate: `${g}deg` })), { duration: 2200, easing: 'ease-in-out' })
}
onMounted(() => {
  const el = (quien.value as { $el?: HTMLElement })?.$el ?? (quien.value as HTMLElement)
  saltar(el, { transform: 'translateY(105%)' }, { con: 'suave', delay: 220, hasta: { transform: 'none' } as never })
  const letrero = el?.parentElement?.querySelector('.letrero')
  if (letrero) animar(letrero, [-24, 15, -9, 5, -2, 0].map((g) => ({ rotate: `${g}deg` })), { duration: 2600, delay: 120, easing: 'ease-in-out' })
})
</script>

<style scoped>
.fachada { margin-inline: calc(var(--orilla) * -1); }
.fachada__pared { position: relative; height: 188px; margin-top: -50px; overflow: hidden; background: var(--pared); }
/* Cuelga de dos hilos: se mece si se le toca */
.letrero { position: absolute; left: 26px; top: 0; padding: 78px 0 0; border: 0; background: none; transform-origin: 50% 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.letrero i { position: absolute; top: 0; width: 2px; height: 82px; background: #5b5470; } .letrero i:nth-child(1) { left: 20px; } .letrero i:nth-child(2) { right: 20px; }
.letrero span { display: grid; place-items: center; width: 92px; height: 92px; border: 5px solid #fff; border-radius: 24px; background: #fff; box-shadow: 0 8px 16px -4px rgba(11, 6, 28, 0.36); overflow: hidden; }
.letrero img { width: 100%; height: 100%; object-fit: cover; border-radius: 18px; }
.letrero .pieza-mercado { width: 82%; }
.fachada__quien { position: absolute; right: 22px; bottom: -26px; width: 142px; }
.fachada__quien > * { display: block; width: 100%; }
.fachada__atiende { position: absolute; right: 142px; bottom: 16px; padding: 4px 11px; background: var(--lau-etiqueta); color: var(--lau-etiqueta-tinta); font-weight: 650; font-size: 0.875rem; box-shadow: 0 3px 6px rgba(11, 6, 28, 0.24); transform: rotate(-5deg); }
.fachada__mostrador { position: relative; height: 16px; background: #d99a3d; box-shadow: 0 6px 0 #b9782a, 0 12px 16px -4px rgba(11, 6, 28, 0.34); }
.fachada__texto { display: grid; justify-items: start; gap: 8px; padding: 28px var(--orilla) 0; }
.fachada h1 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 2.125rem; line-height: 1.04; letter-spacing: 0; overflow-wrap: anywhere; }
@media (max-width: 359px) { .fachada__atiende { display: none; } }
@media (min-width: 768px) {
  .fachada { margin-inline: 0; } .fachada__pared { height: 250px; margin-top: -58px; } .fachada__mostrador { border-radius: 0 0 8px 8px; }
  .letrero { left: 56px; padding-top: 92px; } .letrero i { height: 96px; } .letrero span { width: 122px; height: 122px; border-radius: 30px; } .letrero img { border-radius: 24px; }
  .fachada__quien { right: 70px; bottom: -34px; width: 192px; } .fachada__atiende { right: 250px; bottom: 30px; font-size: 1rem; }
  .fachada__texto { padding: 30px 0 0; } .fachada h1 { font-size: 3rem; }
}
</style>
