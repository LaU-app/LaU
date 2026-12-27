<template>
  <span v-if="propio" class="util-propio"><template v-if="contenido.utilidades_count">Le sirvió a {{ contenido.utilidades_count }}</template></span>
  <button v-else ref="boton" type="button" class="util" :class="{ 'esta-marcado': marcado }" :aria-pressed="marcado" @click.stop="tocar">
    <span class="util__palabra">Me sirve
      <svg class="util__linea" viewBox="0 0 72 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5.400c8-3.600 13.500 1.900 21 .4 7.800-1.600 12.400-2.800 20.300-1.700 8.200 1.100 14.200 2.200 26.700-.3" /></svg>
    </span>
    <span v-if="contenido.utilidades_count" class="solo-lector">, le sirvió a </span><span v-if="contenido.utilidades_count" class="util__total"><NumeroVivo :valor="contenido.utilidades_count" /></span>
    <span class="util__chispas" aria-hidden="true"><i /><i /></span>
  </button>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { alternarUtil } from '@/utils/useUtilidad'
import NumeroVivo from './NumeroVivo.vue'
import { RESORTE, animar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { avisar } from '@/utils/useAvisos'
import { useSesion } from '@/utils/useSesion'

const props = defineProps({ contenido: { type: Object, required: true }, clase: { type: String, default: 'hilo' } })
const router = useRouter()
const sesion = useSesion()
const boton = ref(null)

const marcado = computed(() => Boolean(props.contenido.user_marco_util))
const autor = computed(() => props.contenido.user_id ?? props.contenido.user?.id)
const propio = computed(() => sesion.autenticado && autor.value === sesion.user?.id)

/* Presión, trazo y dos chispas en 220 ms. Solo ocurre al tocar, nunca al pintar la lista. */
function celebrar() {
  const el = boton.value
  if (!el) return
  animar(el, [{ transform: 'scale(0.86)' }, { transform: 'none' }], { ...RESORTE.salto })
  estallar(el, { stickers: ['foco', 'estrella'], cantidad: 14, fuerza: 0.85 })
  animar(el.querySelector('.util__linea'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 200 })
  el.querySelectorAll('.util__chispas i').forEach((chispa, i) => {
    const giro = i ? 42 : -8
    animar(chispa, [
      { opacity: 0, transform: `rotate(${giro}deg) translateY(4px) scale(0.4)` },
      { opacity: 1, transform: `rotate(${giro}deg) translateY(-6px) scale(1)`, offset: 0.55 },
      { opacity: 0, transform: `rotate(${giro}deg) translateY(-11px) scale(0.7)` },
    ], { duration: 220, fill: 'both' })
  })
}

async function tocar() {
  if (!sesion.autenticado) {
    avisar('Entrá para marcar lo que te sirve.', { accion: { texto: 'Entrar', alTocar: () => router.push('/login') } })
    return
  }
  const pedido = alternarUtil(props.contenido, props.clase)
  if (marcado.value) celebrar()
  const { ok, error } = await pedido
  if (!ok) avisar(error.message, { error: true })
}
</script>

<style scoped>
.util { position: relative; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 6px 14px; border: 1.5px solid var(--lau-linea); border-radius: 999px; background: transparent; color: var(--lau-tinta-2); font-weight: 650; font-size: 0.9375rem; line-height: 1.2; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.util.esta-marcado { border-color: transparent; background: var(--lau-util-suave); color: var(--lau-util); }
.util__palabra { position: relative; padding-bottom: 2px; }
.util__linea { position: absolute; left: -2px; right: -2px; bottom: -5px; width: calc(100% + 4px); height: 7px; overflow: visible; transform: scaleX(0); transform-origin: 0 50%; opacity: 0; }
.util__linea path { fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.esta-marcado .util__linea { transform: none; opacity: 1; }
.util__total { font-variant-numeric: tabular-nums; }
.util__chispas { position: absolute; top: 2px; right: 14px; pointer-events: none; }
.util__chispas i { position: absolute; width: 3px; height: 9px; border-radius: 2px; background: var(--lau-util); opacity: 0; }
.util__chispas i + i { left: 7px; }
.util-propio { font-size: 0.9375rem; color: var(--lau-util); font-weight: 600; }
@media (hover: hover) { .util:not(.esta-marcado):hover { border-color: var(--lau-util); color: var(--lau-util); } }
</style>
