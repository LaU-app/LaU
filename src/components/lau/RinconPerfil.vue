<template>
  <!--
    El rincón de cada persona. Tres capas: la tapa de color, la hoja levantada y, por delante, el recorte que se asoma
    por encima del borde de la hoja. Alrededor flotan sus cosas: cualquiera las puede agarrar, lanzar y chocar.
  -->
  <section ref="raiz" class="rincon" :class="{ 'esta-decorando': decorando }" :style="{ '--tapa': TAPAS[tapa].color }" :aria-label="`Rincón de ${persona.name}`">
    <div ref="tapaEl" class="rincon__tapa" aria-hidden="true"><i class="rincon__trama" /></div>
    <div ref="hoja" class="rincon__hoja" aria-hidden="true" />
    <div class="rincon__esquina es-izq"><slot name="izquierda" /></div>
    <div class="rincon__esquina es-der"><slot name="derecha" /></div>
    <div ref="retratoEl" class="rincon__retrato" @click="saludar"><RetratoFicha :persona="persona" amplio :gesto="gesto" /></div>
    <div ref="etiqueta" class="rincon__etiqueta"><h1 tabindex="-1">{{ persona.name }}</h1><p>@{{ persona.username }}</p></div>

    <div ref="escenario" class="rincon__escena" :aria-label="decorando ? 'Tus objetos' : `Las cosas de ${persona.name}`" role="group">
      <div v-for="(o, i) in objetos" :key="o.id" :ref="(el) => anotar(o.id, el)" class="objeto" :class="{ 'es-elegido': decorando && elegido === o.id }" role="button" tabindex="0" :aria-label="`${o.tipo === 'texto' ? `Texto «${o.valor}»` : STICKERS[o.valor] ?? 'Sticker'}. Se puede mover con las flechas`" @keydown="teclas($event, o)">
        <div class="objeto__flota" :style="{ '--d': `${3.6 + (i % 5) * 0.7}s`, '--r': `${-(i * 1.3).toFixed(1)}s`, '--g': `${i % 2 ? 3 : -3}deg` }"><ObjetoRincon :o="o" /></div>
      </div>
    </div>
    <Transition name="ordenar"><button v-if="movido && !decorando" type="button" class="rincon__ordenar" @click="ordenar"><ion-icon :icon="refresh" aria-hidden="true" />Ordenar</button></Transition>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { refresh } from 'ionicons/icons'
import ObjetoRincon from './ObjetoRincon.vue'
import RetratoFicha from './RetratoFicha.vue'
import { crearEscena } from '@/utils/fisica'
import { CURVAS, RESORTE, TIEMPO, animar, movimientoReducido, saltar, tomarAvatar, viajar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { TAPAS, imagenesDe, rinconDe } from '@/utils/rincon'
import { STICKERS } from '@/utils/stickers'

/** borrador: { tapa, objetos } mientras se decora; sin él se muestra lo guardado */
const props = defineProps({ persona: { type: Object, required: true }, decorando: Boolean, borrador: { type: Object, default: null } })
const elegido = defineModel('elegido', { type: String, default: null })
const guardado = computed(() => rinconDe(props.persona))
const vista = computed(() => props.borrador ?? guardado.value)
const tapa = computed(() => vista.value.tapa)
const objetos = computed(() => vista.value.objetos)
const raiz = ref(null), tapaEl = ref(null), hoja = ref(null), retratoEl = ref(null), etiqueta = ref(null), escenario = ref(null)
const movido = ref(false)
let escena = null, vivas = []
const piezas = new Map()
const anotar = (id, el) => (el ? piezas.set(id, el) : piezas.delete(id))

const enPx = (o) => ({ x: (o.x / 100) * escenario.value.clientWidth, y: (o.y / 100) * escenario.value.clientHeight, giro: o.giro, escala: o.escala })
/** Pone en escena lo que falta, saca lo que ya no está y refleja giro y tamaño que se cambian con botones */
function sincronizar() {
  if (!escena || !escenario.value?.clientWidth) return
  for (const clave of [...escena.cuerpos.keys()]) if (!objetos.value.some((o) => o.id === clave)) escena.quitar(clave)
  for (const o of objetos.value) {
    const el = piezas.get(o.id)
    if (!el) continue
    const c = escena.cuerpos.get(o.id), hw = el.offsetWidth / 2, hh = el.offsetHeight / 2
    if (!c || c.el !== el) escena.agregar(o.id, { el, hw, hh, r: Math.min(46, Math.max(hw, hh) * 0.8), ...enPx(o) })
    else if (props.decorando) { Object.assign(c, { hw, hh, giro: o.giro, escala: o.escala }); escena.poner(c) }
  }
}
/** Al decorar, lo que se mueve en pantalla vuelve al borrador */
function anotarPosiciones() {
  if (!props.decorando) return
  const W = escenario.value.clientWidth, H = escenario.value.clientHeight
  for (const o of objetos.value) {
    const c = escena.cuerpos.get(o.id)
    if (c) Object.assign(o, { x: +Math.min(100, Math.max(0, (c.x / W) * 100)).toFixed(1), y: +Math.min(100, Math.max(0, (c.y / H) * 100)).toFixed(1), giro: +((((c.giro + 180) % 360) + 360) % 360 - 180).toFixed(1), escala: +c.escala.toFixed(2) })
  }
}
const claveDe = (c) => [...escena.cuerpos].find(([, q]) => q === c)?.[0]
function pulsar(c) {
  if (props.decorando) return
  const o = objetos.value.find((q) => q.id === claveDe(c))
  c.vy = -430; c.vg = 380; c.casa = null // un toque lo hace brincar
  const [img] = imagenesDe([o].filter(Boolean))
  if (img) estallar(c.el, { stickers: [img, img, img], cantidad: 8, fuerza: 0.8 })
  movido.value = true
}
/** Al tocar a la persona se ríe un instante */
const gesto = ref(null)
let serio = null
function saludar() {
  if (props.decorando) return
  gesto.value = { ojos: 'felices', boca: 'risa', cejas: 'altas' }
  clearTimeout(serio)
  serio = setTimeout(() => (gesto.value = null), 1100)
  saltar(retratoEl.value, { transform: 'translateY(16px) scale(1.07, 0.88)', opacity: 1 })
  estallar(retratoEl.value, { stickers: imagenesDe(objetos.value).slice(0, 5), cantidad: 14 })
}
function ordenar() {
  escena.ordenar(Object.fromEntries(objetos.value.map((o) => [o.id, enPx(o)])))
  movido.value = false
}
function teclas(e, o) {
  const c = escena?.cuerpos.get(o.id), paso = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]
  if (!c) return
  if (paso) { e.preventDefault(); c.casa = null; c.x += paso[0]; c.y += paso[1]; elegido.value = o.id; movido.value = true; escena.despertar() }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegido.value = o.id; if (!props.decorando) { pulsar(c); escena.despertar() } }
}

/* ---- Llegada ---- la hoja sube, la persona se asoma por el borde, cae la etiqueta y sus cosas salen de atrás suyo */
function cancelar() { vivas.forEach((a) => a.cancel()); vivas = [] }
function entrar(origen) {
  cancelar()
  const el = retratoEl.value
  if (!el || !escena) return
  const r = el.getBoundingClientRect(), base = escenario.value.getBoundingClientRect(), t0 = origen ? 110 : 60
  vivas = [
    saltar(hoja.value, { transform: 'translateY(150px)', opacity: 1 }, { con: 'suave' }),
    origen ? viajar(el, origen, { duration: TIEMPO.entrada + 40 }) : saltar(el, { transform: 'translateY(150px) scale(0.86)', opacity: 0 }, { delay: t0 }),
    animar(etiqueta.value, [{ opacity: 0, transform: 'translateY(-46px) rotate(9deg) scale(1.3)' }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: 'none' }], { ...RESORTE.salto, delay: t0 + 200 }),
  ].filter(Boolean)
  if (movimientoReducido()) return
  let i = 0
  for (const c of escena.cuerpos.values()) {
    const casa = { x: c.x, y: c.y, giro: c.giro }
    Object.assign(c, { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height * 0.55, giro: casa.giro + (i % 2 ? 120 : -120), vx: 0, vy: 0, vg: 0, casa: null })
    escena.poner(c)
    vivas.push(animar(c.el.firstElementChild, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: t0 + 130 + i * 55 }))
    setTimeout(() => { c.casa = casa; escena?.despertar() }, t0 + 130 + i++ * 55)
  }
}
function recibir() {
  const origen = tomarAvatar(props.persona.username)
  const medir = (quedan) => (retratoEl.value?.getBoundingClientRect().width ? (sincronizar(), entrar(origen)) : quedan && requestAnimationFrame(() => medir(quedan - 1)))
  if (origen) medir(8)
}
/** La tapa se queda atrás y la persona se despide despacio mientras se baja */
function desplazar(y) {
  if (movimientoReducido() || !tapaEl.value) return
  const n = Math.max(0, Math.min(320, y))
  tapaEl.value.style.transform = y < 0 ? `scale(${1 - y * 0.004})` : `translate3d(0, ${n * 0.42}px, 0)`
  retratoEl.value.style.translate = `0 ${n * 0.16}px`
  escenario.value.style.translate = `0 ${n * -0.08}px`
}

let medidor = null, ancho = 0
onMounted(async () => {
  escena = crearEscena(escenario.value, {
    puedeGirar: () => props.decorando,
    alTocar: (c) => { if (props.decorando) elegido.value = claveDe(c) },
    alPulsar: pulsar,
    alSoltar: () => { anotarPosiciones(); if (!props.decorando && [...escena.cuerpos.values()].some((c) => c.movido)) movido.value = true },
  })
  await nextTick()
  sincronizar()
  ancho = escenario.value.clientWidth
  entrar(tomarAvatar(props.persona.username))
  if (typeof ResizeObserver === 'undefined') return
  medidor = new ResizeObserver(() => {
    const W = escenario.value?.clientWidth
    if (!W || Math.abs(W - ancho) < 2) return
    ancho = W
    for (const o of objetos.value) { const c = escena.cuerpos.get(o.id); if (c) { Object.assign(c, enPx(o), { casa: null, vx: 0, vy: 0 }); escena.poner(c) } }
  })
  medidor.observe(escenario.value)
})
watch(objetos, () => nextTick(sincronizar), { deep: true })
watch(() => props.decorando, (si) => { if (!si) { elegido.value = null; movido.value = false; nextTick(() => { sincronizar(); ordenar() }) } })
watch(tapa, () => { if (props.decorando) animar(tapaEl.value, [{ filter: 'brightness(1.5)' }, { filter: 'none' }], { duration: 380, easing: CURVAS.sale }) })
onBeforeUnmount(() => { cancelar(); clearTimeout(serio); medidor?.disconnect(); escena?.cerrar(); escena = null })
/** Un objeto recién agregado cae desde arriba */
async function soltar(id) {
  await nextTick()
  sincronizar()
  const c = escena?.cuerpos.get(id)
  if (!c) return
  const casa = { x: c.x, y: c.y, giro: c.giro }
  Object.assign(c, { y: -40, giro: c.giro - 90, casa })
  escena.despertar()
}
defineExpose({ cancelar, recibir, desplazar, soltar, anotarPosiciones })
</script>

<style scoped>
/* Lo que se asoma por los lados se corta en el borde: la pantalla no se desplaza de costado */
.rincon { position: relative; height: 372px; isolation: isolate; overflow-x: clip; --linea: 142px; }
.rincon__tapa { position: absolute; z-index: -2; inset: calc(-1 * var(--ion-safe-area-top, 0px)) 0 auto; height: 260px; background: var(--tapa); overflow: hidden; transform-origin: 50% 0; transition: background-color 300ms ease; }
/* Estrellas de la casa, en movimiento muy lento */
.rincon__trama { position: absolute; inset: -120px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='%23fff' fill-opacity='.17'%3E%3Cpath d='M30 12l5 12 13-3-7 11 9 9-13 2 1 13-9-10-11 7 3-13-12-5 12-4-3-13 11 6z'/%3E%3Ccircle cx='92' cy='34' r='6'/%3E%3Cpath d='M84 78l3 8 9-2-5 8 6 6-9 1 1 9-6-7-8 5 3-9-9-3 9-3-3-9 8 5z'/%3E%3Ccircle cx='24' cy='92' r='4'/%3E%3C/g%3E%3C/svg%3E"); animation: deriva 26s linear infinite; }
@keyframes deriva { to { transform: translate(120px, 120px); } }
.rincon__hoja { position: absolute; z-index: -1; inset: var(--linea) 0 -40px; border-radius: 34px 34px 0 0; background: var(--lau-papel); box-shadow: 0 -10px 34px -8px rgba(11, 6, 28, 0.34); clip-path: inset(-70px 0 0 0); }
.rincon__retrato { position: absolute; z-index: 1; left: calc(50% - 104px); top: 50px; width: 208px; cursor: pointer; transform-origin: 50% 100%; -webkit-tap-highlight-color: transparent; }
.rincon__etiqueta { position: absolute; z-index: 2; inset: 284px 12px auto; display: grid; justify-items: center; gap: 0; text-align: center; pointer-events: none; }
.rincon__etiqueta h1 { max-width: 100%; padding: 6px 18px 7px; border-radius: 3px 5px 2px 6px / 5px 2px 6px 3px; background: var(--lau-tinta); color: var(--lau-papel); font-size: 1.5rem; line-height: 1.12; outline: none; overflow-wrap: anywhere; box-shadow: 0 8px 18px -8px rgba(11, 18, 36, 0.5); }
.rincon__etiqueta p { margin: -3px 0 0; padding: 4px 14px 5px; border-radius: 2px 6px 4px 5px; background: var(--lau-superficie); color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; box-shadow: 0 6px 14px -8px rgba(11, 18, 36, 0.35); }
.rincon__esquina { position: absolute; z-index: 5; top: 8px; display: flex; }
.es-izq { left: 8px; } .es-der { right: 8px; }
.rincon__esquina :deep(.lau-icono) { background: rgba(255, 255, 255, 0.94); color: #172033; font-size: 1.3125rem; }

.rincon__escena { position: absolute; z-index: 3; inset: 0; pointer-events: none; }
.objeto { position: absolute; left: 0; top: 0; width: max-content; cursor: grab; pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; will-change: transform; }
.objeto:focus-visible { outline: 3px solid var(--lau-accion); outline-offset: 4px; border-radius: 14px; }
.objeto.esta-agarrado { z-index: 9; cursor: grabbing; }
.objeto__flota { animation: flota var(--d) ease-in-out var(--r) infinite alternate; }
.esta-agarrado .objeto__flota { animation-play-state: paused; filter: drop-shadow(0 14px 12px rgba(11, 6, 28, 0.28)); }
@keyframes flota { from { transform: translateY(-5px) rotate(calc(var(--g) * -1)); } to { transform: translateY(6px) rotate(var(--g)); } }
.esta-decorando .objeto__flota { animation: none; }
.esta-decorando .es-elegido::after { content: ''; position: absolute; inset: -7px; border: 2.5px dashed var(--lau-accion); border-radius: 16px; background: rgba(var(--lau-accion-rgb), 0.08); pointer-events: none; }
.esta-decorando .rincon__retrato { cursor: default; }
.rincon__ordenar { position: absolute; z-index: 6; right: 12px; bottom: 6px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: var(--lau-tinta); color: var(--lau-papel); font-weight: 650; cursor: pointer; box-shadow: var(--lau-sombra-2); }
.ordenar-enter-active { transition: transform 360ms var(--lau-asiento), opacity 160ms ease; } .ordenar-leave-active { transition: transform 160ms ease, opacity 160ms ease; }
.ordenar-enter-from, .ordenar-leave-to { opacity: 0; transform: translateY(18px) scale(0.8); }
@media (min-width: 768px) { .rincon { height: 446px; --linea: 158px; } .rincon__tapa { height: 300px; } .rincon__retrato { width: 262px; left: calc(50% - 131px); top: 44px; } .rincon__etiqueta { inset-block-start: 338px; } .rincon__etiqueta h1 { font-size: 2rem; } .objeto :deep(.pegatina) { width: 88px; height: 88px; } .objeto :deep(.texto) { font-size: 1.25rem; max-width: 260px; } }
@media (prefers-reduced-motion: reduce) { .objeto__flota, .rincon__trama { animation: none; } }
</style>
