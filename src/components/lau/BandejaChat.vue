<template>
  <section class="bandeja" aria-label="Conversaciones">
    <header class="bandeja__cabeza"><h1 tabindex="-1">Mensajes</h1><button type="button" class="lau-icono" aria-label="Escribir a alguien" @click="nuevo = true"><ion-icon :icon="createOutline" aria-hidden="true" /></button></header>
    <div class="bandeja__buscar"><ion-icon :icon="searchOutline" aria-hidden="true" /><input v-model="texto" class="lau-entrada" type="search" placeholder="Buscar conversación" aria-label="Buscar conversación" /></div>
    <p v-if="sinConexion" class="bandeja__aviso" role="status">Sin conexión en vivo. Los mensajes llegan al reconectar.</p>
    <div ref="listado" class="bandeja__lista" @scroll.passive="bandeja.scroll = $event.target.scrollTop">
      <div v-if="['inicial', 'cargando'].includes(bandeja.estado)" aria-busy="true"><p class="solo-lector" role="status">Cargando conversaciones</p><div v-for="i in 5" :key="i" class="fila"><span class="lau-esqueleto" style="width: 48px; height: 48px; border-radius: 15px" /><span class="fila__datos"><span class="lau-esqueleto" style="width: 50%; height: 15px" /><span class="lau-esqueleto" style="width: 80%; height: 13px; margin-top: 8px" /></span></div></div>
      <EstadoVacio v-else-if="bandeja.estado === 'error'" titulo="No cargaron tus mensajes" :texto="bandeja.error?.message" accion="Reintentar" @accion="cargarBandeja" />
      <EstadoVacio v-else-if="!bandeja.contactos.length" titulo="Todavía no tenés conversaciones" texto="Escribile a quien te ayudó en un hilo, desde su perfil." accion="Buscar a alguien" pieza="libreta" @accion="nuevo = true" />
      <p v-else-if="!visibles.length" class="bandeja__nada" role="status">No hay conversaciones con «{{ texto }}».</p>
      <ul v-else>
        <li v-for="p in visibles" :key="p.id" v-asoma="{ desde: 'translateX(-44px)' }">
          <button type="button" class="fila" :class="{ 'tiene-nuevos': p.unread_count }" :aria-current="p.id === activa ? 'true' : undefined" @click="abrir(p.id)">
            <span class="fila__foto"><Retrato :user="p" :lado="48" /><i v-if="p.is_online" /></span>
            <span class="fila__datos">
              <span class="fila__arriba"><strong>{{ p.name }}</strong><ion-icon v-if="bandeja.favoritos.includes(p.id)" :icon="star" aria-label="Favorita" /><time :datetime="p.last_message_date">{{ hace(p.last_message_date) }}</time></span>
              <span class="fila__abajo"><span>{{ p.last_message_mine ? 'Vos: ' : '' }}{{ p.last_message }}</span><span v-if="p.unread_count" class="lau-contador">{{ p.unread_count }}<span class="solo-lector"> sin leer</span></span></span>
              <span v-if="p.is_online" class="solo-lector">En línea</span>
            </span>
          </button>
        </li>
      </ul>
    </div>
    <DialogoLau v-if="nuevo" ref="dialogo" titulo="Escribir a…" :ancho="460" @cerrar="nuevo = false"><BuscarPersonas @elegir="(p) => { dialogo.cerrar(); abrir(p.id) }" /></DialogoLau>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { IonIcon, useIonRouter } from '@ionic/vue'
import { createOutline, searchOutline, star } from 'ionicons/icons'
import BuscarPersonas from './BuscarPersonas.vue'
import DialogoLau from './DialogoLau.vue'
import EstadoVacio from './EstadoVacio.vue'
import Retrato from './Retrato.vue'
import { useBandeja } from '@/utils/useChat'
import { useTamano } from '@/utils/useTamano'
import { hace } from '@/utils/formato'

const props = defineProps({ activa: { type: Number, default: null } })
const ionRouter = useIonRouter()
const { esMovil } = useTamano()
const { bandeja, cargarBandeja, sinConexion } = useBandeja()
const texto = ref('')
const nuevo = ref(false)
const dialogo = ref(null)
const listado = ref(null)
const plano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const visibles = computed(() => {
  const q = plano(texto.value.trim().replace(/^@/, ''))
  const lista = q ? bandeja.contactos.filter((c) => plano(`${c.name} ${c.username} ${c.last_message}`).includes(q)) : bandeja.contactos
  return [...lista].sort((a, b) => bandeja.favoritos.includes(b.id) - bandeja.favoritos.includes(a.id))
})
function abrir(id) {
  if (id === props.activa) return
  ionRouter.navigate(`/tabs/chat/${id}`, esMovil.value ? 'forward' : 'none', 'push')
}
onMounted(() => {
  cargarBandeja()
  if (listado.value) listado.value.scrollTop = bandeja.scroll
})
</script>

<style scoped>
.bandeja { display: flex; flex-direction: column; min-width: 0; height: 100%; background: var(--lau-papel); }
.bandeja__cabeza { display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: calc(4px + var(--ion-safe-area-top, 0px)) 8px 4px 16px; }
.bandeja__cabeza h1 { font-size: 1.5rem; outline: none; }
.bandeja__buscar { position: relative; padding: 0 16px 12px; }
.bandeja__buscar ion-icon { position: absolute; left: 30px; top: 14px; font-size: 1.25rem; color: var(--lau-tinta-3); pointer-events: none; }
.bandeja__buscar input { padding-left: 44px; border-radius: 999px; }
.bandeja__aviso { margin: 0 16px 10px; padding: 10px 14px; border-radius: var(--lau-r-1); background: var(--lau-encuesta-suave); color: var(--lau-tinta); font-size: 0.9375rem; }
.bandeja__lista { flex: 1; min-height: 0; overflow-y: auto; padding-bottom: calc(var(--lau-nav-space) + 12px); }
.bandeja__nada { padding: 16px; color: var(--lau-tinta-2); }
ul { margin: 0; padding: 0; list-style: none; }
.fila { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 72px; padding: 10px 16px; border: 0; background: none; color: var(--lau-tinta); text-align: left; line-height: 1.35; cursor: pointer; }
.fila:focus-visible { outline-offset: -3px; }
.fila[aria-current] { background: var(--lau-accion-suave); }
.fila__foto { position: relative; flex: none; display: grid; }
.fila__foto i { position: absolute; right: -2px; bottom: -2px; width: 14px; height: 14px; border: 3px solid var(--lau-papel); border-radius: 50%; background: var(--lau-util); box-sizing: content-box; width: 9px; height: 9px; }
.fila__datos { flex: 1; min-width: 0; }
.fila__arriba, .fila__abajo { display: flex; align-items: center; gap: 8px; }
.fila__arriba strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.fila__arriba ion-icon { flex: none; font-size: 0.875rem; color: var(--lau-encuesta-texto); }
.fila__arriba time { flex: none; margin-left: auto; font-size: 0.875rem; color: var(--lau-tinta-3); }
.fila__abajo > span:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--lau-tinta-2); }
.tiene-nuevos strong, .tiene-nuevos .fila__abajo > span:first-child { font-weight: 700; color: var(--lau-tinta); }
@media (hover: hover) { .fila:not([aria-current]):hover { background: var(--lau-superficie-2); } }
</style>
