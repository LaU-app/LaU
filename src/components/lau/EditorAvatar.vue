<template>
  <div class="armar">
    <div class="armar__modelos" role="group" aria-label="Empezar desde un modelo">
      <button type="button" class="armar__azar" @click="sorprender"><svg ref="dado" :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker('dado')" /><span>Al azar</span></button>
      <button v-for="n in AVATARES" :key="n" type="button" class="armar__modelo" :aria-pressed="avatar === n - 1" :aria-label="`Modelo ${n}`" :data-avatar="n - 1" @click="usarModelo(n - 1)"><Retrato :user="{ retrato: { avatar: n - 1 } }" :lado="58" /></button>
    </div>

    <div class="armar__grupos" role="tablist" aria-label="Qué cambiar" @keydown="flechas">
      <span class="armar__marca" :style="{ transform: `translateX(${lugar * 100}%)` }" aria-hidden="true" />
      <button v-for="g in GRUPOS" :id="`armar-${g.id}`" :key="g.id" type="button" role="tab" :aria-selected="grupo === g.id" :tabindex="grupo === g.id ? 0 : -1" aria-controls="armar-panel" @click="grupo = g.id">{{ g.texto }}</button>
    </div>

    <div id="armar-panel" ref="panel" role="tabpanel" :aria-labelledby="`armar-${grupo}`" class="armar__panel">
      <div v-for="k in actual.claves" :key="k" class="armar__rasgo">
        <h3 :id="`rasgo-${k}`">{{ RASGOS[k].titulo }}</h3>
        <div v-if="RASGOS[k].colores" class="armar__fila" role="radiogroup" :aria-labelledby="`rasgo-${k}`">
          <button v-for="(c, i) in RASGOS[k].colores" :key="c" type="button" role="radio" class="armar__color" :aria-checked="rasgos[k] === c" :aria-label="`${RASGOS[k].titulo}, color ${i + 1}`" :data-rasgo="`${k}-${c}`" :style="{ '--c': c }" @click="cambiar(k, c)" />
        </div>
        <div v-else class="armar__fila" role="radiogroup" :aria-labelledby="`rasgo-${k}`">
          <button v-for="o in RASGOS[k].opciones" :key="o.id" type="button" role="radio" class="armar__opcion" :aria-checked="rasgos[k] === o.id" :data-rasgo="`${k}-${o.id}`" @click="cambiar(k, o.id)"><i><img :src="muestra(k, o.id)" alt="" width="72" height="72" :style="VISTAS[k]" /></i><span>{{ o.texto }}</span></button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Retrato from './Retrato.vue'
import { GRUPOS, MODELOS, RASGOS, alAzar } from '@/utils/avatar/rasgos'
import { AVATARES, urlAvatar } from '@/utils/usuario'
import { RESORTE, animar, entrarDesde } from '@/utils/movimiento'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'

const avatar = defineModel('avatar', { type: Number, required: true })
const rasgos = defineModel('rasgos', { type: Object, required: true })
const grupo = ref('pelo')
const lugar = computed(() => GRUPOS.findIndex((g) => g.id === grupo.value))
const actual = computed(() => GRUPOS[lugar.value])
const panel = ref(null)
const dado = ref(null)
watch(lugar, (n, a) => entrarDesde(panel.value, n > a ? 1 : -1, { distancia: 40 }))

const cambiar = (k, v) => (rasgos.value = { ...rasgos.value, [k]: v })
function usarModelo(n) {
  avatar.value = n
  rasgos.value = { ...MODELOS[n] }
}
function sorprender() {
  animar(dado.value, [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(300deg) scale(1.25)', offset: 0.55 }, { transform: 'rotate(360deg) scale(1)' }], { ...RESORTE.salto })
  rasgos.value = alAzar()
}
/* Cada opción se muestra puesta en tu avatar, con zoom en la parte que cambia */
const cerca = (x, y, z) => ({ transform: `translate(${x}%, ${y}%) scale(${z})` })
const VISTAS = { ojos: cerca(0, -40, 1.75), mirada: cerca(0, -40, 1.75), cejas: cerca(0, -26, 1.75), nariz: cerca(0, -70, 2.4), boca: cerca(0, -78, 2.2), barba: cerca(0, -48, 1.6), pecas: cerca(0, -62, 2), mejillas: cerca(0, -62, 1.8), lentes: cerca(0, -38, 1.6), aretes: cerca(0, -44, 1.5), ropa: cerca(0, -46, 1.45), pelo: cerca(0, -14, 1.24), adorno: cerca(0, -14, 1.24) }
const muestra = (k, v) => urlAvatar({ ...rasgos.value, extra: 'sin', [k]: v })
function flechas(e) {
  const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!paso) return
  e.preventDefault()
  grupo.value = GRUPOS[(lugar.value + paso + GRUPOS.length) % GRUPOS.length].id
  document.getElementById(`armar-${grupo.value}`)?.focus()
}
</script>

<style scoped>
.armar { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 560px; }
.armar__modelos, .armar__fila { display: flex; gap: 8px; margin: 0 -16px; padding: 4px 16px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
.armar button { flex: none; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.armar__modelo { padding: 3px; border: 3px solid transparent; border-radius: 25px; background: none; line-height: 0; transition: transform var(--lau-t-toque) var(--lau-curva); }
.armar__modelo:active, .armar__opcion:active, .armar__color:active { transform: scale(0.92); }
.armar__modelo[aria-pressed='true'] { border-color: var(--lau-accion); }
.armar__azar { display: grid; justify-items: center; align-content: center; gap: 0; width: 72px; padding: 4px; border: 0; border-radius: 22px; background: var(--lau-superficie-2); color: var(--lau-tinta); font-size: 0.8125rem; font-weight: 650; }
.armar__azar svg { width: 38px; height: 38px; }
.armar__grupos { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); padding: 4px; border-radius: 999px; background: var(--lau-superficie-2); }
.armar__grupos button { position: relative; min-height: 44px; border: 0; background: none; color: var(--lau-tinta-2); font-weight: 650; transition: color 200ms ease; }
.armar__grupos button[aria-selected='true'] { color: var(--lau-tinta); }
.armar__marca { position: absolute; left: 4px; top: 4px; bottom: 4px; width: calc((100% - 8px) / 4); border-radius: 999px; background: var(--lau-superficie); box-shadow: var(--lau-sombra-1); transition: transform var(--lau-t-menu) var(--lau-asiento); }
.armar__panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.armar__rasgo h3 { margin-bottom: 4px; font-size: 1rem; }
.armar__opcion { display: grid; justify-items: center; gap: 4px; width: 84px; padding: 5px 4px 7px; border: 2px solid transparent; border-radius: 20px; background: var(--lau-superficie-2); color: var(--lau-tinta-2); font-size: 0.8125rem; font-weight: 600; line-height: 1.15; overflow: hidden; scroll-snap-align: center; transition: transform var(--lau-t-toque) var(--lau-curva); }
.armar__opcion i { display: block; width: 72px; height: 72px; border-radius: 15px; overflow: hidden; }
.armar__opcion img { display: block; }
.armar__opcion[aria-checked='true'] { border-color: var(--lau-accion); background: var(--lau-superficie); color: var(--lau-tinta); }
.armar__color { width: 44px; height: 44px; padding: 0; border: 3px solid var(--lau-superficie); border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px var(--lau-linea); transition: transform var(--lau-t-toque) var(--lau-curva), box-shadow 160ms ease; }
.armar__color[aria-checked='true'] { box-shadow: 0 0 0 3px var(--lau-accion); }
@media (min-width: 768px) { .armar__fila { flex-wrap: wrap; } .armar__modelos { flex-wrap: wrap; justify-content: center; gap: 4px; } .armar__modelo :deep(.retrato) { --lado: 46px !important; } .armar__modelo { border-radius: 21px; } .armar__azar { width: 58px; font-size: 0.75rem; } .armar__azar svg { width: 28px; height: 28px; } }
</style>
