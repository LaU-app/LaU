<template>
  <aside ref="lateral" class="lateral">
    <!-- El mismo indicador morado de la cápsula, que aquí viaja en vertical -->
    <span class="lateral__viaje" :class="{ 'es-visible': lugar }" :style="lugar ? { transform: `translate(${lugar.x}px, ${lugar.y}px)`, width: `${lugar.w}px`, height: `${lugar.h}px` } : undefined" aria-hidden="true"><i ref="indicador" /></span>
    <router-link class="lateral__logo" to="/tabs/tab1" aria-label="LaU, ir a Inicio"><LauLogo :alto="52" etiqueta="" /></router-link>

    <nav aria-label="Navegación principal">
      <button v-for="item in principales" :key="item.id" type="button" class="lateral__opcion" :aria-current="item.id === estado.item ? 'page' : undefined" @click="tocar(item, $event)">
        <span class="lateral__icono"><Retrato v-if="item.id === 'perfil'" :user="sesion.user" :lado="28" redondo /><ion-icon v-else :icon="item.id === estado.item ? item.activo : item.icono" aria-hidden="true" />
          <span v-if="insignia(item.id)" class="lau-contador">{{ insignia(item.id) > 99 ? '99+' : insignia(item.id) }}<span class="solo-lector"> sin leer</span></span>
        </span>
        <span class="lateral__texto">{{ item.texto }}</span>
      </button>
    </nav>

    <button v-if="sesion.autenticado" type="button" class="lau-boton lau-boton--borde lateral__crear es-neutro" aria-label="Crear publicación" @click="abrirEditor('texto', { desde: $event.currentTarget })">
      <ion-icon :icon="add" aria-hidden="true" /><span class="lateral__texto">Crear</span>
    </button>
    <template v-else>
      <router-link class="lau-boton lau-boton--primario lateral__crear" to="/register">Crear cuenta</router-link>
      <router-link class="lau-boton lau-boton--texto lateral__crear" to="/login">Entrar</router-link>
    </template>

    <nav v-if="sesion.autenticado" class="lateral__campus" aria-label="Tu campus">
      <p class="lateral__rotulo" aria-hidden="true">Tu campus</p>
      <template v-for="grupo in grupos" :key="grupo.modulo">
        <button type="button" class="lateral__opcion" :aria-current="grupo.modulo === estado.modulo && !grupo.hijos ? 'page' : undefined" :aria-expanded="grupo.modulo === estado.modulo" @click="ir(grupo.items[0])">
          <span class="lateral__icono"><ion-icon :icon="grupo.icono" aria-hidden="true" /></span><span class="lateral__texto">{{ grupo.texto }}</span>
        </button>
        <div v-if="grupo.modulo === estado.modulo" class="lateral__sub">
          <button v-for="item in grupo.items" :key="item.id" type="button" class="lateral__opcion" :aria-current="item.id === estado.item ? 'page' : undefined" @click="ir(item)">
            <span class="lateral__icono" :data-icono="item.id"><ion-icon :icon="item.id === estado.item ? item.activo : item.icono" aria-hidden="true" />
              <span v-if="insignia(item.id)" class="lau-contador">{{ insignia(item.id) }}</span></span>
            <span class="lateral__texto">{{ item.texto }}</span>
          </button>
        </div>
      </template>
    </nav>

    <button v-if="sesion.autenticado" type="button" class="lateral__opcion lateral__fin" :aria-current="estado.item === 'ajustes' ? 'page' : undefined" @click="ir(AJUSTES)">
      <span class="lateral__icono"><ion-icon :icon="estado.item === 'ajustes' ? AJUSTES.activo : AJUSTES.icono" aria-hidden="true" /></span><span class="lateral__texto">Ajustes</span>
    </button>
  </aside>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add, bagHandleOutline, bookOutline } from 'ionicons/icons'
import LauLogo from './LauLogo.vue'
import Retrato from './Retrato.vue'
import { AJUSTES, AVISOS, ESTUDIO, FORO, TIENDA, useNavegacion } from '@/utils/useNavegacion'
import { useEditor } from '@/utils/useEditor'
import { useSesion } from '@/utils/useSesion'
import { CURVAS, TIEMPO, animar, recordarAvatar } from '@/utils/movimiento'

const { estado, insignia, ir } = useNavegacion()
const { abrirEditor } = useEditor()
const sesion = useSesion()
// Tu retrato sale del menú hacia el perfil
function tocar(item, e) {
  if (item.id === 'perfil') recordarAvatar(e.currentTarget, sesion.user?.username)
  ir(item)
}
const principales = computed(() => (sesion.autenticado ? [FORO[0], FORO[1], FORO[2], AVISOS, FORO[3]] : [FORO[0]]))

/* El indicador se mide sobre la opción activa: los grupos se despliegan y cambian de alto */
const lateral = ref(null)
const indicador = ref(null)
const lugar = ref(null)
function medir() {
  if (!lateral.value) return // ya se desmontó
  const el = lateral.value.querySelector('.lateral__opcion[aria-current]')
  if (!el) return (lugar.value = null)
  const a = lateral.value.getBoundingClientRect(), b = el.getBoundingClientRect()
  lugar.value = { x: b.left - a.left, y: b.top - a.top + lateral.value.scrollTop, w: b.width, h: b.height }
}
watch(() => [estado.value.item, estado.value.modulo, sesion.autenticado], async () => {
  const antes = lugar.value
  await nextTick()
  medir()
  if (antes && lugar.value && antes.y !== lugar.value.y) animar(indicador.value, [{ transform: 'none' }, { transform: 'scale(0.94, 1.12)', offset: 0.4 }, { transform: 'none' }], { duration: TIEMPO.menu, easing: CURVAS.desliza })
})
let observador = null
onMounted(() => {
  medir()
  if (typeof ResizeObserver === 'undefined') return
  observador = new ResizeObserver(() => requestAnimationFrame(medir))
  observador.observe(lateral.value)
})
onBeforeUnmount(() => observador?.disconnect())
const grupos = [
  { modulo: 'estudio', texto: 'Estudio', icono: bookOutline, items: ESTUDIO, hijos: true },
  { modulo: 'tienda', texto: 'Marketplace', icono: bagHandleOutline, items: TIENDA, hijos: true },
]
</script>

<style scoped>
.lateral__viaje { position: absolute; left: 0; top: 0; pointer-events: none; opacity: 0; transition: transform var(--lau-t-menu) var(--lau-desliza), opacity 200ms ease; }
.lateral__viaje.es-visible { opacity: 1; }
.lateral__viaje i { display: block; height: 100%; border-radius: 26px; background: var(--lau-marca); box-shadow: 0 4px 12px rgba(138, 43, 226, 0.28); }
.lateral { position: relative; display: flex; flex-direction: column; gap: 2px; flex: none; width: 84px; height: 100%; padding: 20px 8px 16px; overflow-y: auto; scrollbar-width: none; }
.lateral__logo { display: grid; place-items: center; min-height: 48px; margin-bottom: 12px; border-radius: var(--lau-r-1); }
nav { display: grid; gap: 2px; }
.lateral__opcion { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; width: 100%; min-height: 56px; padding: 6px 4px; border: 0; border-radius: 26px; background: none; color: var(--lau-tinta-2); font-size: 0.75rem; font-weight: 600; line-height: 1.15; cursor: pointer; text-align: center; }
.lateral__icono { position: relative; display: grid; place-items: center; min-width: 28px; font-size: 1.5rem; transition: transform var(--lau-t-toque) var(--lau-curva); }
.lateral__icono .lau-contador { position: absolute; left: 14px; top: -7px; }
.lateral__opcion { position: relative; transition: color 200ms ease; }
.lateral__opcion[aria-current] { color: #fff; }
.lateral__opcion:active .lateral__icono { transform: scale(0.9); }
.lateral__crear { margin: 10px auto; width: 52px; height: 52px; padding: 0; }
.es-neutro { background: var(--lau-superficie); border-color: var(--lau-linea); }
.lateral__crear .lateral__texto { display: none; }
a.lateral__crear { width: 100%; height: auto; font-size: 0.8125rem; padding: 6px; border-radius: var(--lau-r-2); text-align: center; }
.lateral__rotulo { display: none; }
.lateral__campus { padding-top: 8px; border-top: 1px solid var(--lau-linea); }
.lateral__sub .lateral__opcion { min-height: 48px; }
.lateral__fin { margin-top: auto; }
@media (hover: hover) { .lateral__opcion:not([aria-current]):hover { background: var(--lau-superficie-2); color: var(--lau-tinta); } }

@media (min-width: 1100px) {
  .lateral { width: 220px; padding: 24px 0 20px; }
  .lateral__logo { justify-items: start; padding-left: 14px; }
  .lateral__opcion { flex-direction: row; justify-content: flex-start; gap: 14px; min-height: 48px; padding: 8px 14px; font-size: 1rem; text-align: left; }
  .lateral__crear { width: 100%; height: 48px; margin: 14px 0; }
  .lateral__crear .lateral__texto { display: inline; }
  a.lateral__crear { font-size: 1rem; border-radius: 999px; margin-bottom: 0; }
  .lateral__rotulo { display: block; margin: 6px 14px; font-size: 0.875rem; color: var(--lau-tinta-3); }
  .lateral__sub { margin-left: 16px; padding-left: 6px; border-left: 2px solid var(--lau-linea); }
  .lateral__sub .lateral__opcion { min-height: 44px; font-size: 0.9375rem; }
}
</style>
