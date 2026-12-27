<template>
  <!-- Lo que dejó el bloque que acaba de terminar: tiempo, tarea y meta del día -->
  <section class="resumen" aria-label="Resumen del bloque" role="status">
    <button type="button" class="resumen__cerrar" aria-label="Cerrar resumen" @click="study.dismissSummary()"><ion-icon :icon="close" aria-hidden="true" /></button>
    <p class="resumen__mas">+<NumeroVivo :valor="contado" /><small>{{ unidad }}</small></p>
    <div class="resumen__texto">
      <h2>{{ titulo }}</h2>
      <p v-if="tarea">{{ tarea.status === 'completed' ? `Terminaste «${tarea.title}».` : tarea.estimated_pomodoros ? `«${tarea.title}»: ${tarea.completed_pomodoros ?? 0} de ${tarea.estimated_pomodoros} bloques.` : `Sumado a «${tarea.title}».` }}</p>
      <p v-else-if="datos.activity">Sumado a «{{ datos.activity }}».</p>
      <p>{{ falta ? `Te faltan ${falta} min para la meta de hoy.` : '¡Cumpliste la meta de hoy!' }}</p>
    </div>
    <span class="es-barra" :style="{ '--v': avanceMeta }"><i /></span>
    <button v-if="tarea?.id && tarea.status !== 'completed'" type="button" class="es-chip" :disabled="guardando" @click="terminar"><ion-icon :icon="checkmark" aria-hidden="true" />Ya terminé esta tarea</button>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { checkmark, close } from 'ionicons/icons'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import tasksService from '@/services/tasksService'
import type { BlockSummary } from '@/types/study'
import { avanceMeta, metaHoy, segundosHoy } from '@/utils/estudio/hoy'
import type { Tarea } from '@/utils/estudio/tareas'
import { lluvia } from '@/utils/estudio/fiesta'
import { study } from '@/utils/useStudy'

const props = defineProps<{ datos: BlockSummary; tarea: Tarea | null }>()
const minutos = computed(() => Math.floor(props.datos.seconds / 60))
const enSegundos = computed(() => props.datos.seconds < 60)
const contado = ref(0), unidad = computed(() => (enSegundos.value ? 's' : 'min'))
const titulo = computed(() => (props.datos.full ? ['¡Bloque completo!', '¡Uno más!', '¡Qué nivel!', '¡Imparable!'][(props.datos.completed - 1 + 4) % 4] : 'Tu tiempo cuenta'))
const falta = computed(() => Math.max(0, Math.ceil(metaHoy.value - segundosHoy.value / 60)))
const guardando = ref(false), error = ref('')
async function terminar() {
  guardando.value = true
  try {
    await tasksService.completeTask(props.tarea!.id)
    lluvia({ stickers: ['estrella', 'cohete', 'birrete'], cantidad: 22 })
    study.revision.value++
  } catch { error.value = 'No pudimos marcarla. Probá de nuevo.' } finally { guardando.value = false }
}
onMounted(() => setTimeout(() => { contado.value = enSegundos.value ? props.datos.seconds : minutos.value }, 380))
</script>
<style scoped>
.resumen { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px 16px; padding: 16px 18px; border-radius: var(--lau-r-3); background: var(--es-amarillo); color: #241a00; text-align: left; box-shadow: var(--lau-sombra-2); }
.resumen__cerrar { position: absolute; right: 4px; top: 4px; display: grid; place-items: center; width: 44px; height: 44px; border: 0; background: none; font-size: 1.375rem; }
.resumen__mas { font-family: var(--lau-marquesina); font-size: 3rem; line-height: 1; }
.resumen__mas small { font: 700 1rem var(--lau-texto); margin-left: 3px; }
.resumen__texto { padding-right: 30px; line-height: 1.35; }
.resumen h2 { font-family: var(--lau-titular); font-size: 1.25rem; }
.resumen .es-barra { grid-column: 1 / -1; height: 10px; background: rgba(36, 26, 0, 0.18); --es-tono: #241a00; }
.resumen .es-chip { grid-column: 1 / -1; border-color: #241a00; color: #241a00; }
</style>
