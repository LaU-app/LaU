<template>
  <!-- La mesa: el reloj es la tabla, la gente se asoma alrededor y el árbol da la sombra -->
  <div ref="escena" class="escena">
    <ArbolMesa class="escena__arbol" :segundos="segundos" :cayendo="cayendo" />
    <TransitionGroup name="lugar">
      <ComensalMesa v-for="p in sentados" :key="p.persona.id" :ref="(c) => anotar(p.persona.id, c)" v-bind="p" :contento="contentos.has(p.persona.id)" @tocar="$emit('tocar', p.persona.id)" />
    </TransitionGroup>
    <button v-if="libre" type="button" class="escena__libre" :style="{ '--x': libre.x, '--y': libre.y, '--a': libre.ancho }" aria-label="Invitar a alguien a este lugar" @click="$emit('invitar')"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="34" r="21" /><path d="M14 92q2-34 36-34t36 34" /></svg><ion-icon :icon="add" aria-hidden="true" /></button>
    <div class="escena__mesa"><slot /></div>
    <span v-for="p in sentados" :key="p.persona.id" class="escena__tarjeta" :class="{ 'es-yo': p.yo, 'es-ausente': p.estado === 'ausente' }" :style="{ '--x': p.asiento.tarjeta.x, '--y': p.asiento.tarjeta.y, '--g': `${p.asiento.giro * 0.4}deg` }" aria-hidden="true"><i v-if="p.estado === 'enfoque'" />{{ p.yo ? 'Vos' : nombreCorto(p.persona.name) }}</span>
    <TransitionGroup name="globo"><span v-for="p in hablando" :key="`${p.persona.id}${burbujas[p.persona.id]}`" class="escena__globo" :class="{ 'es-derecha': p.asiento.x > 0.5 }" role="status" :style="{ '--x': p.asiento.x, '--y': p.asiento.y - p.asiento.ancho * 0.5 }"><span class="solo-lector">{{ p.persona.name }} dice: </span>{{ burbujas[p.persona.id] }}</span></TransitionGroup>
  </div>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add } from 'ionicons/icons'
import type { FotoMesa, GestoMesa, Momento } from '@/types/mesa'
import { asientoLibre, asientos, enSuLugar } from '@/utils/mesa/asientos'
import { estadoDe, nombreCorto } from '@/utils/mesa/estado'
import { fraseDe, gestoDe } from '@/utils/mesa/gestos'
import { estallar } from '@/utils/estudio/fiesta'
import { movimientoReducido } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import ArbolMesa from './ArbolMesa.vue'
import ComensalMesa from './ComensalMesa.vue'

const props = defineProps<{ mesa: FotoMesa; momento: Momento | null; ahora: number; segundos: number; yo: number | null; elegido: number | null; conLugar: boolean }>()
defineEmits<{ (e: 'tocar', id: number): void; (e: 'invitar'): void }>()
const escena = ref<HTMLElement | null>(null)
const cayendo = computed(() => props.momento?.fase === 'corto' || props.momento?.fase === 'largo')
const hayLibre = computed(() => props.conLugar && props.mesa.miembros.length < props.mesa.tope)
const lugares = computed(() => asientos(props.mesa.miembros.length))
const sentados = computed(() => enSuLugar(props.mesa.miembros, props.yo).map((persona, i) => ({ persona: persona!, asiento: lugares.value[i], estado: estadoDe(persona!, props.momento, props.ahora), yo: persona!.id === props.yo, elegido: persona!.id === props.elegido })))
const hablando = computed(() => sentados.value.filter((p) => burbujas[p.persona.id]))
const libre = computed(() => (hayLibre.value ? asientoLibre(props.mesa.miembros.length) : null))

/* ---- Lo que se mandan ---- una frase sale en globo; lo demás vuela de quien lo manda a quien lo recibe */
const piezas = new Map<number, InstanceType<typeof ComensalMesa>>(), relojes = new Set<ReturnType<typeof setTimeout>>()
const anotar = (id: number, c: unknown) => { if (c) piezas.set(id, c as InstanceType<typeof ComensalMesa>); else piezas.delete(id) }
const burbujas = reactive<Record<number, string>>({}), contentos = reactive(new Set<number>()), turnos = new Map<number, number>()
function luego(ms: number, hacer: () => void) { const t = setTimeout(() => { relojes.delete(t); hacer() }, ms); relojes.add(t) }
function alegrar(id: number, sticker: string) {
  piezas.get(id)?.brincar()
  contentos.add(id)
  estallar(piezas.get(id)?.elemento ?? null, { stickers: [sticker], cantidad: 7, fuerza: 0.6 })
  luego(1500, () => contentos.delete(id))
}
function centro(id: number) {
  const r = piezas.get(id)?.elemento?.getBoundingClientRect(), base = escena.value?.getBoundingClientRect()
  return r && base ? { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height * 0.45 } : null
}
function volar(de: number, para: number, sticker: string, espera: number) {
  const a = centro(de), b = centro(para)
  if (!a || !b || !escena.value || movimientoReducido()) return alegrar(para, sticker)
  const pieza = document.createElement('span')
  pieza.className = 'escena__vuela'
  pieza.innerHTML = `<svg viewBox="${CAJA_STICKER}">${pintarSticker(sticker)}</svg>`
  escena.value.append(pieza)
  const alto = Math.min(a.y, b.y) - 40, en = (p: { x: number; y: number }, mas: string) => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) ${mas}`
  const vuelo = pieza.animate([{ transform: en(a, 'scale(0.3) rotate(-30deg)'), opacity: 0 }, { transform: en(a, 'scale(1) rotate(-12deg)'), opacity: 1, offset: 0.18, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' }, { transform: en({ x: (a.x + b.x) / 2, y: alto }, 'scale(1.25) rotate(40deg)'), offset: 0.6, easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)' }, { transform: en(b, 'scale(0.7) rotate(130deg)'), opacity: 1 }], { duration: 880, delay: espera, fill: 'both' })
  vuelo.onfinish = vuelo.oncancel = () => { pieza.remove(); alegrar(para, sticker) }
}
function decir(id: number, texto: string) {
  const turno = (turnos.get(id) ?? 0) + 1
  turnos.set(id, turno)
  burbujas[id] = texto
  piezas.get(id)?.brincar()
  luego(3600, () => { if (turnos.get(id) === turno) delete burbujas[id] })
}
function recibir({ de, para, tipo }: GestoMesa) {
  const frase = fraseDe(tipo), gesto = gestoDe(tipo)
  if (frase) decir(de, frase)
  else if (gesto) {
    const otros = para !== null ? [para] : props.mesa.miembros.map((m) => m.id).filter((id) => id !== de)
    if (otros.length) otros.forEach((id, i) => volar(de, id, gesto.sticker, i * 70)); else alegrar(de, gesto.sticker)
  }
}
const festejar = (id: number) => alegrar(id, 'flor')
onBeforeUnmount(() => { relojes.forEach(clearTimeout); piezas.clear() })
/** Quien se sienta saluda; en pleno bloque, entra en silencio */
const saludar = (id: number) => { if (props.momento?.fase !== 'enfoque') luego(420, () => decir(id, '¡Llegué!')) }
defineExpose({ recibir, festejar, saludar })
</script>
<style scoped>
.escena { --r: min(118px, 30vw); --cy: calc(var(--r) * 2.6); position: relative; z-index: 2; width: 100%; max-width: 620px; height: calc(var(--cy) + var(--r)); margin: 0 auto; }
.escena__arbol { position: absolute; z-index: 0; left: 50%; bottom: calc(var(--r) * 1.6); width: calc(var(--r) * 3.7); translate: -50% 0; }
.escena__mesa { position: absolute; z-index: 2; left: 50%; top: var(--cy); width: calc(var(--r) * 2); height: calc(var(--r) * 2); translate: -50% -50%; --cifra: calc(var(--r) * 0.5); }
.escena__tarjeta { position: absolute; z-index: 3; left: calc(50% + var(--x) * var(--r)); top: calc(var(--cy) + var(--y) * var(--r)); display: flex; align-items: center; gap: 5px; max-width: 78px; padding: 2px 9px 3px; border-radius: 3px 5px 2px 6px / 5px 2px 6px 3px; background: #fffdf5; color: #172033; font-family: var(--lau-titular); font-weight: 700; font-size: 0.875rem; line-height: 1.25; white-space: nowrap; overflow: hidden; box-shadow: 0 1px 2px rgba(11, 18, 36, 0.22), 0 6px 10px -5px rgba(11, 18, 36, 0.5); transform: translate(-50%, -50%) rotate(var(--g)); transition: left 620ms var(--lau-asiento), top 620ms var(--lau-asiento), opacity 300ms ease; pointer-events: none; }
.escena__tarjeta.es-yo { background: var(--es-amarillo); }
.escena__tarjeta.es-ausente { opacity: 0.6; }
.escena__tarjeta i { width: 8px; height: 8px; flex: none; border-radius: 50%; background: #12b76a; }
.escena__libre { position: absolute; z-index: 1; left: calc(50% + var(--x) * var(--r)); top: calc(var(--cy) + var(--y) * var(--r)); width: calc(var(--a) * var(--r) * 0.8); aspect-ratio: 1; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--cielo-tinta); translate: -50% -50%; transition: left 620ms var(--lau-asiento), top 620ms var(--lau-asiento); }
.escena__libre svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 3; stroke-dasharray: 6 7; stroke-linecap: round; opacity: 0.6; }
.escena__libre ion-icon { position: absolute; left: 50%; top: 34%; translate: -50% -50%; font-size: 1.625rem; }
.escena :deep(.escena__vuela) { position: absolute; z-index: 9; left: 0; top: 0; width: 58px; pointer-events: none; }
.escena :deep(.escena__vuela svg) { display: block; overflow: visible; filter: drop-shadow(0 6px 7px rgba(20, 12, 40, 0.35)); }
.escena__globo { position: absolute; z-index: 5; left: calc(50% + var(--x) * var(--r)); top: calc(var(--cy) + var(--y) * var(--r)); width: max-content; max-width: 150px; margin-left: -14px; padding: 7px 13px 8px; border-radius: 18px 18px 18px 5px; background: #fff; color: #172033; font-family: var(--lau-titular); font-weight: 700; font-size: 1.0625rem; line-height: 1.15; box-shadow: 0 8px 18px -6px rgba(11, 6, 28, 0.5); translate: 0 -70%; transform-origin: 10% 100%; pointer-events: none; }
.escena__globo.es-derecha { left: auto; right: calc(50% - var(--x) * var(--r)); margin: 0 -14px 0 0; border-radius: 18px 18px 5px 18px; transform-origin: 90% 100%; }
.globo-enter-active { transition: transform 380ms var(--lau-asiento), opacity 140ms ease; } .globo-leave-active { transition: transform 180ms ease, opacity 180ms ease; }
.globo-enter-from, .globo-leave-to { opacity: 0; transform: scale(0.3) rotate(-14deg); }
/* Llegar es asomarse; irse, agacharse detrás de la mesa */
.lugar-enter-active, .lugar-leave-active { transition: left 620ms var(--lau-asiento), top 620ms var(--lau-asiento), transform 560ms var(--lau-asiento), opacity 260ms ease !important; }
.lugar-enter-from, .lugar-leave-to { transform: translate(-50%, 6%) scale(0.5) !important; opacity: 0; }
@media (min-width: 768px) { .escena { --r: 146px; } .escena__tarjeta { max-width: 120px; font-size: 1rem; padding: 3px 12px 4px; } .escena :deep(.escena__vuela) { width: 78px; } }
@media (max-height: 720px) and (max-width: 767px) { .escena { --r: min(92px, 27vw); } }
@media (prefers-reduced-motion: reduce) { .escena__tarjeta, .escena__libre, .lugar-enter-active, .lugar-leave-active, .globo-enter-active, .globo-leave-active { transition: none !important; } }
</style>
