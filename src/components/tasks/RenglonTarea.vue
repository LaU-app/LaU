<template>
  <!-- Crear una tarea con un renglón y Enter. El día y la prioridad son un toque; lo demás, en el formulario completo -->
  <form class="renglon" :class="{ 'es-abierto': abierto }" @submit.prevent="crear" @focusin="abierto = true">
    <div class="renglon__campo"><label class="solo-lector" for="renglon-titulo">Nueva tarea</label><input id="renglon-titulo" ref="campo" v-model="titulo" maxlength="255" autocomplete="off" enterkeyhint="done" placeholder="¿Qué tenés que hacer?" /><button ref="boton" type="submit" aria-label="Agregar tarea" :disabled="!titulo.trim() || guardando"><ion-icon :icon="add" aria-hidden="true" /></button></div>
    <div class="renglon__mas" :inert="!abierto || undefined"><div>
      <div class="renglon__chips" role="group" aria-label="Para cuándo"><button v-for="o in opciones" :key="o.texto" type="button" class="es-chip" :aria-pressed="dia === o.dia" @click="dia = o.dia">{{ o.texto }}</button></div>
      <div class="renglon__pie"><button type="button" class="es-chip" :class="`es-${prioridad}`" :aria-label="`Prioridad ${taskPriority[prioridad]}. Tocá para cambiar`" @click="prioridad = SIGUE[prioridad]"><i aria-hidden="true" />{{ taskPriority[prioridad] }}</button><button type="button" class="es-enlace" @click="detallar">Más detalles</button></div>
    </div></div>
    <p v-if="error" class="renglon__error" role="alert">{{ error }}</p>
  </form>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add } from 'ionicons/icons'
import { taskPriority } from '@/utils/studyPresentation'
import { crearTarea, diaDe, finDelDia, letraDia, nombreDia, sumarDias, type Tarea } from '@/utils/estudio/tareas'
import { animar } from '@/utils/movimiento'

const props = defineProps<{ diaElegido: string | null }>()
const emit = defineEmits<{ (e: 'creada', tarea: Tarea, sinConexion: boolean): void; (e: 'detallar', datos: Partial<Tarea>): void }>()
const SIGUE: Record<string, string> = { low: 'medium', medium: 'high', high: 'low' }
const titulo = ref(''), dia = ref<string | null>(null), prioridad = ref('medium'), abierto = ref(false), guardando = ref(false), error = ref('')
const campo = ref<HTMLInputElement | null>(null), boton = ref<HTMLElement | null>(null)
const opciones = computed(() => {
  const hoy = diaDe(), lista: { texto: string; dia: string | null }[] = [{ texto: 'Sin fecha', dia: null }, { texto: 'Hoy', dia: hoy }, { texto: 'Mañana', dia: sumarDias(hoy, 1) }]
  if (dia.value && !lista.some((o) => o.dia === dia.value)) lista.push({ texto: nombreDia(dia.value).replace(/ de .*/, '').replace(/^\S+/, letraDia(dia.value)), dia: dia.value })
  else lista.push({ texto: 'En una semana', dia: sumarDias(hoy, 7) })
  return lista
})
watch(() => props.diaElegido, (d) => { dia.value = d; if (d) abierto.value = true })
const datos = () => ({ title: titulo.value.trim(), priority: prioridad.value, due_date: dia.value ? finDelDia(dia.value) : null })
async function crear() {
  if (!titulo.value.trim() || guardando.value) return
  guardando.value = true
  error.value = ''
  try {
    const r = await crearTarea(datos())
    titulo.value = ''
    prioridad.value = 'medium'
    animar(boton.value, [{ transform: 'none' }, { transform: 'scale(1.3) rotate(90deg)' }, { transform: 'none' }], { duration: 420 })
    emit('creada', r.data, Boolean(r.offline))
    campo.value?.focus()
  } catch { error.value = 'No pudimos guardarla. Probá de nuevo.' } finally { guardando.value = false }
}
function detallar() { emit('detallar', datos()); titulo.value = '' }
</script>
<style scoped>
.renglon { padding: 8px; border-radius: 30px; background: var(--lau-superficie); box-shadow: var(--lau-sombra-2); }
.renglon__campo { display: flex; align-items: center; gap: 4px; }
.renglon input { flex: 1; min-width: 0; height: 50px; padding: 0 8px 0 16px; border: 0; outline: 0; background: none; font-size: 1.125rem; }
.renglon:has(input:focus-visible) { box-shadow: 0 0 0 3px var(--lau-accion); }
.renglon input::placeholder { color: var(--lau-tinta-3); opacity: 1; }
.renglon__campo button { display: grid; place-items: center; width: 50px; height: 50px; flex: none; border: 0; border-radius: 50%; background: var(--lau-marca); color: #fff; font-size: 1.75rem; }
.renglon__campo button:disabled { background: var(--lau-superficie-2); color: var(--lau-tinta-3); }
.renglon__mas { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 340ms var(--lau-desliza); }
.es-abierto .renglon__mas { grid-template-rows: 1fr; }
.renglon__mas > div { min-height: 0; min-width: 0; overflow: hidden; }
.renglon__chips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -8px; padding: 10px 12px 0; }
.renglon__chips .es-chip { flex: none; padding: 0 14px; }
.renglon__pie { display: flex; align-items: center; justify-content: space-between; padding: 8px 4px 2px; }
.renglon__pie .es-chip { border-color: transparent; background: var(--lau-superficie-2); }
.renglon__pie i { width: 12px; height: 12px; border-radius: 50%; background: #ffb020; }
.renglon__pie .es-high i { background: var(--es-tomate); }
.renglon__pie .es-low i { background: #2fbf75; }
.renglon__error { padding: 6px 12px; color: var(--lau-peligro); }
@media (prefers-reduced-motion: reduce) { .renglon__mas { transition: none; } }
</style>
