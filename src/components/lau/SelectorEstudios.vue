<template>
  <div class="estudios">
    <label v-if="conUniversidad" class="lau-campo"><span class="lau-campo__rotulo">Universidad</span>
      <select class="lau-entrada" :value="universidad?.id ?? ''" :disabled="fija || cargando" @change="elegirUniversidad($event.target.value)"><option value="" disabled>{{ cargando ? 'Cargando…' : 'Elegí tu universidad' }}</option><option v-for="u in universidades" :key="u.id" :value="u.id">{{ u.nombre }}</option></select>
      <span v-if="fija" class="lau-ayuda">La reconocimos por tu correo.</span></label>
    <label class="lau-campo"><span class="lau-campo__rotulo">Carrera{{ opcional ? ' (opcional)' : '' }}</span>
      <select class="lau-entrada" :value="carrera?.id ?? ''" :disabled="(conUniversidad && !universidad) || cargandoCarreras" @change="$emit('update:carrera', carreras.find((c) => c.id === Number($event.target.value)) ?? null)"><option value="">{{ cargandoCarreras ? 'Cargando…' : opcional ? 'Todavía no sé' : 'Elegí tu carrera' }}</option><option v-for="c in carreras" :key="c.id" :value="c.id">{{ c.nombre }}</option></select></label>
    <p v-if="error" class="lau-error" role="alert">{{ error }} <button type="button" class="lau-boton lau-boton--texto" @click="empezar">Reintentar</button></p>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { UniversidadService } from '@/services/universidad'

const props = defineProps({ universidad: { type: Object, default: null }, carrera: { type: Object, default: null }, conUniversidad: { type: Boolean, default: true }, fija: Boolean, opcional: Boolean })
const emit = defineEmits(['update:universidad', 'update:carrera'])
const universidades = ref([])
const carreras = ref([])
const cargando = ref(false)
const cargandoCarreras = ref(false)
const error = ref('')
const datos = (r) => r.data ?? r

async function cargarCarreras() {
  if (props.conUniversidad && !props.universidad) { carreras.value = []; return }
  cargandoCarreras.value = true
  try {
    carreras.value = datos(props.conUniversidad ? await UniversidadService.getCarreras(props.universidad.id) : await UniversidadService.getAllCarreras())
    error.value = ''
  } catch {
    error.value = 'No pudimos cargar las carreras.'
  } finally {
    cargandoCarreras.value = false
  }
}
async function empezar() {
  error.value = ''
  if (props.conUniversidad) {
    cargando.value = true
    try {
      universidades.value = datos(await UniversidadService.getUniversidades())
    } catch {
      error.value = 'No pudimos cargar las universidades.'
    } finally {
      cargando.value = false
    }
  }
  if (!error.value) await cargarCarreras()
}
function elegirUniversidad(id) {
  emit('update:carrera', null)
  emit('update:universidad', universidades.value.find((u) => u.id === Number(id)) ?? null)
}
watch(() => props.universidad?.id, cargarCarreras)
onMounted(empezar)
</script>

<style scoped>
.estudios { display: grid; gap: 18px; }
.lau-campo > .lau-ayuda { display: block; }
</style>
