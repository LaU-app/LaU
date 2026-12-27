<template>
  <div class="lau-barra__velo" :class="{ 'esta-oculta': estado.oculta }" aria-hidden="true" />
  <!--
    La cápsula flotante de LaU: indicador morado que viaja entre destinos y, aparte, el botón de crear.
    En Estudio y Marketplace la cápsula se corre y aparece la burbuja de Inicio. Todo sale de la ruta.
  -->
  <ion-tab-bar ref="barra" slot="bottom" class="lau-barra" :class="[`modulo-${estado.modulo}`, { 'esta-oculta': estado.oculta, 'es-cristal': isGlassMode }]">
    <nav ref="escenario" aria-label="Navegación principal" :inert="estado.oculta || undefined">
      <button v-if="enModulo" type="button" class="lateral-redondo es-inicio" @click="ir(FORO[0])">
        <SuperficieMenu :ancho="alto" :alto="alto" /><ion-icon :icon="homeOutline" aria-hidden="true" /><span class="solo-lector">Inicio</span>
      </button>

      <div class="capsula">
        <SuperficieMenu :ancho="anchoCapsula" :alto="alto" />
        <span class="capsula__pista" aria-hidden="true"><span class="capsula__viaje" :class="{ 'es-visible': indice >= 0 }" :style="{ transform: `translateX(${ultimo * 100}%)` }"><i ref="indicador" /></span></span>
        <button v-for="item in opciones" :key="item.id" type="button" class="opcion" :aria-current="item.id === estado.item ? 'page' : undefined" @click="tocar(item, $event)">
          <span class="opcion__icono" :data-icono="item.id">
            <Retrato v-if="item.id === 'perfil'" :user="sesion.user" :lado="34" redondo />
            <ion-icon v-else :icon="item.id === estado.item ? item.activo : item.icono" aria-hidden="true" />
            <span v-if="insignia(item.id)" class="lau-contador">{{ insignia(item.id) > 99 ? '99+' : insignia(item.id) }}<span class="solo-lector"> sin leer</span></span>
          </span>
          <span class="solo-lector">{{ item.texto }}</span>
        </button>
      </div>

      <button v-if="!enModulo" type="button" class="lateral-redondo es-crear" @click="abrirEditor('texto', { desde: $event.currentTarget })">
        <SuperficieMenu :ancho="alto" :alto="alto" /><ion-icon :icon="add" aria-hidden="true" /><span class="solo-lector">Crear</span>
      </button>
    </nav>
  </ion-tab-bar>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon, IonTabBar } from '@ionic/vue'
import { add, homeOutline } from 'ionicons/icons'
import Retrato from './Retrato.vue'
import SuperficieMenu from './SuperficieMenu.vue'
import { ESTUDIO, FORO, TIENDA, useNavegacion } from '@/utils/useNavegacion'
import { useEditor } from '@/utils/useEditor'
import { useGlassMode } from '@/utils/useGlassMode'
import { useSesion } from '@/utils/useSesion'
import { CURVAS, TIEMPO, animar, recordarAvatar } from '@/utils/movimiento'

const { estado, insignia, ir } = useNavegacion()
const { abrirEditor } = useEditor()
const { isGlassMode } = useGlassMode()
const sesion = useSesion()
// Tu retrato sale de la barra hacia el perfil
function tocar(item, e) {
  if (item.id === 'perfil') recordarAvatar(e.currentTarget, sesion.user?.username)
  ir(item)
}
const enModulo = computed(() => estado.value.modulo !== 'foro')
const opciones = computed(() => ({ estudio: ESTUDIO, tienda: TIENDA })[estado.value.modulo] ?? FORO)
const indice = computed(() => opciones.value.findIndex((o) => o.id === estado.value.item))
// Sin destino activo (un perfil ajeno, Ajustes) el indicador se desvanece donde estaba, no viaja al primero
const ultimo = ref(Math.max(indice.value, 0))
const indicador = ref(null)
const escenario = ref(null)

watch(indice, async (n, antes) => {
  if (n < 0) return
  ultimo.value = n
  if (antes < 0) return
  // Se estira al salir y se asienta al llegar; el icono responde cuando lo alcanza
  const tramo = Math.min(3, Math.abs(n - antes))
  animar(indicador.value, [{ transform: 'none' }, { transform: `scale(${1 + tramo * 0.09}, 0.9)`, offset: 0.4 }, { transform: 'none' }], { duration: TIEMPO.menu, easing: CURVAS.desliza })
  await nextTick()
  animar(escenario.value?.querySelector('[aria-current] .opcion__icono'), [{ transform: 'scale(0.82)' }, { transform: 'scale(1.1)', offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: 40 })
})
watch(() => estado.value.modulo, async () => {
  await nextTick()
  animar(escenario.value?.querySelector('.capsula'), [{ transform: `translateX(${enModulo.value ? -28 : 28}px)`, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: TIEMPO.menu, easing: CURVAS.desliza })
  animar(escenario.value?.querySelector('.lateral-redondo'), [{ transform: 'scale(0.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: TIEMPO.cambio, easing: CURVAS.asienta })
})

/* Medidas reales, solo para el filtro del cristal */
const medida = ref({ ancho: 0, alto: 64 })
const alto = computed(() => medida.value.alto)
const anchoCapsula = computed(() => Math.max(0, medida.value.ancho - alto.value - 12))
let observador = null
// Son enlaces de navegación, no pestañas: ion-tab-bar trae role="tablist" fijo
const barra = ref(null)
onMounted(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => barra.value?.$el.setAttribute('role', 'none')))
  if (typeof ResizeObserver === 'undefined') return
  observador = new ResizeObserver(([{ contentRect: r }]) => r.width > 0 && (medida.value = { ancho: Math.round(r.width), alto: Math.round(r.height) }))
  observador.observe(escenario.value)
})
onBeforeUnmount(() => observador?.disconnect())
</script>

<style scoped>
.lau-barra__velo { position: absolute; inset: auto 0 0; height: calc(var(--lau-nav-space) + 20px); background: linear-gradient(to top, var(--lau-papel) 12%, rgba(var(--lau-papel-rgb), 0.55) 58%, transparent); pointer-events: none; z-index: 19; transition: opacity 200ms ease; }
.lau-barra__velo.esta-oculta { opacity: 0; }
ion-tab-bar.lau-barra { --background: transparent; --border: 0; position: absolute; left: max(14px, env(safe-area-inset-left)); right: max(14px, env(safe-area-inset-right)); bottom: var(--lau-nav-offset); display: block; width: auto; max-width: 560px; height: var(--lau-nav-height); margin: 0 auto; padding: 0 !important; border: 0; contain: none; overflow: visible; z-index: 20; transition: transform var(--lau-t-cambio) var(--lau-desliza), opacity 200ms ease, visibility 0s; }
ion-tab-bar.lau-barra.tab-bar-hidden { display: none; }
ion-tab-bar.esta-oculta { transform: translateY(calc(100% + 24px + env(safe-area-inset-bottom))); opacity: 0; visibility: hidden; transition: transform var(--lau-t-cambio) var(--lau-desliza), opacity 160ms ease, visibility 0s linear var(--lau-t-cambio); }
nav { display: flex; gap: 12px; width: 100%; height: 100%; }
button { margin: 0; padding: 0; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; }

.capsula { position: relative; display: flex; flex: 1; min-width: 0; padding: 0 5px; border-radius: 999px; }
.capsula__pista { position: absolute; inset: 0 5px; pointer-events: none; }
.capsula__viaje { position: absolute; inset: 0 auto 0 0; width: 25%; opacity: 0; transition: transform var(--lau-t-menu) var(--lau-desliza), opacity 200ms ease; }
.capsula__viaje.es-visible { opacity: 1; }
.capsula__viaje i { position: absolute; inset: 6px 2px; border-radius: 26px; background: var(--lau-marca); box-shadow: 0 4px 12px rgba(138, 43, 226, 0.32); }
.opcion { position: relative; display: grid; place-items: center; flex: 1 1 0; min-width: 0; color: var(--lau-tinta-2); transition: color 200ms ease; }
.opcion[aria-current] { color: #fff; }
.opcion:focus-visible { outline-offset: -6px; border-radius: 28px; }
.opcion[aria-current]:focus-visible { outline-color: #fff; outline-offset: -10px; }
.opcion__icono { position: relative; display: grid; place-items: center; font-size: 1.6875rem; transition: transform var(--lau-t-toque) var(--lau-curva); }
.opcion:active .opcion__icono, .lateral-redondo:active > ion-icon { transform: scale(0.88); }
.opcion__icono .lau-contador { position: absolute; left: 15px; top: -8px; height: 22px; min-width: 22px; border: 2px solid var(--lau-superficie); border-radius: 11px; background: var(--lau-peligro); color: var(--lau-sobre-peligro); }

.lateral-redondo { position: relative; display: grid; place-items: center; flex: none; width: var(--lau-nav-height); height: var(--lau-nav-height); border-radius: 50%; color: var(--lau-tinta); font-size: 1.6875rem; }
.lateral-redondo > ion-icon { position: relative; transition: transform var(--lau-t-toque) var(--lau-curva); }
.lateral-redondo:focus-visible { border-radius: 50%; }
.es-crear { font-size: 2.125rem; }
.es-crear > ion-icon { transition: transform 420ms var(--lau-asiento); }
.es-crear:active > ion-icon { transform: rotate(135deg) scale(0.9); }
.es-cristal .opcion:not([aria-current]) { color: var(--lau-tinta); }
</style>
