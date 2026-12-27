<template>
  <section class="meta" :class="{ 'es-lista': cumplida }" aria-label="Meta de hoy">
    <div class="es-fila">
      <span class="meta__sello" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" /><circle class="va" cx="32" cy="32" r="27" pathLength="100" :stroke-dasharray="`${avanceMeta} 110`" :class="{ 'es-nada': !avanceMeta }" /></svg><svg v-if="cumplida" class="meta__sticker" :viewBox="CAJA_STICKER" v-html="pintarSticker('estrella')" /><b v-else>{{ Math.round(avanceMeta) }}%</b></span>
      <div class="crece">
        <h2>{{ cumplida ? 'Meta de hoy, lista' : 'Meta de hoy' }}</h2>
        <p><b><NumeroVivo :valor="minutos" /></b> de {{ metaHoy }} min</p>
      </div>
      <button type="button" class="es-enlace" :aria-expanded="editando" :aria-label="editando ? 'Cerrar la meta de hoy' : 'Cambiar la meta de hoy'" @click="abrir">{{ editando ? 'Cerrar' : 'Cambiar' }}</button>
    </div>
    <div class="meta__editor" :class="{ 'es-abierto': editando }" :inert="!editando || undefined"><div>
      <div class="es-pasos"><button type="button" aria-label="Menos minutos" :disabled="nueva <= 10" @click="nueva = Math.max(10, Math.ceil(nueva / 10) * 10 - 10)"><ion-icon :icon="remove" aria-hidden="true" /></button><output aria-live="polite">{{ nueva }}<small>minutos por día</small></output><button type="button" aria-label="Más minutos" :disabled="nueva >= 720" @click="nueva = Math.min(720, Math.floor(nueva / 10) * 10 + 10)"><ion-icon :icon="add" aria-hidden="true" /></button></div>
      <button type="button" class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="study.busy.value || nueva === metaHoy" @click="guardar">Guardar meta</button>
    </div></div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add, remove } from 'ionicons/icons'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import { avanceMeta, hoy, metaHoy, segundosHoy } from '@/utils/estudio/hoy'
import { lluvia } from '@/utils/estudio/fiesta'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { study } from '@/utils/useStudy'

const editando = ref(false), nueva = ref(metaHoy.value)
const minutos = computed(() => Math.floor(segundosHoy.value / 60)), cumplida = computed(() => avanceMeta.value >= 100)
function abrir() { editando.value = !editando.value; nueva.value = metaHoy.value }
async function guardar() { if (await study.savePreferences({ daily_goal_minutes: nueva.value })) editando.value = false }
// Se festeja cuando la meta se cumple delante tuyo, no cada vez que se abre la pantalla ni al bajarla
watch(cumplida, (si, antes) => { if (si && antes === false && hoy.resumen && study.focusActive.value) lluvia({ stickers: ['estrella', 'birrete', 'rayo', 'corazon'], cantidad: 24 }) })
</script>
<style scoped>
.meta__sello { position: relative; display: grid; place-items: center; width: 64px; height: 64px; flex: none; font: 800 0.9375rem var(--lau-titular); }
.meta__sello > svg:first-child { position: absolute; inset: 0; transform: rotate(-90deg); }
.meta__sello circle { fill: none; stroke: var(--es-hueco); stroke-width: 9; }
.meta__sello .va { stroke: var(--lau-marca); stroke-linecap: round; transition: stroke-dasharray 900ms var(--lau-desliza); }
.meta__sello .es-nada { stroke: transparent; }
.meta__sticker { width: 62px; overflow: visible; animation: sello 700ms var(--lau-asiento) both; }
.es-lista .meta__sello .va { stroke: var(--es-amarillo); }
@keyframes sello { from { transform: scale(0) rotate(-90deg); } }
.meta p { color: var(--lau-tinta-2); }
.meta p b { font-family: var(--lau-titular); font-size: 1.25rem; color: var(--lau-tinta); }
.meta .es-enlace { text-decoration: underline; text-underline-offset: 4px; padding-right: 0; }
.meta__editor { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 340ms var(--lau-desliza); }
.meta__editor.es-abierto { grid-template-rows: 1fr; }
.meta__editor > div { min-height: 0; overflow: hidden; display: grid; gap: 12px; }
.meta__editor .es-pasos { margin-top: 14px; }
@media (prefers-reduced-motion: reduce) { .meta__editor, .meta__sello .va { transition: none; } .meta__sticker { animation: none; } }
</style>
