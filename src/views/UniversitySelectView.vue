<template>
  <MarcoEntrada fondo="equipo" titulo="Encontrá tu campus" texto="Elegí tu universidad y tu carrera. Después creás tu cuenta." volver-a @volver="router.push('/register')">
    <form class="formulario" @submit.prevent="seguir">
      <p v-if="error" class="lau-error formulario__error" role="alert">{{ error }}</p>
      <SelectorEstudios v-model:universidad="universidad" v-model:carrera="carrera" />
      <button type="submit" class="lau-boton lau-boton--primario lau-boton--ancho">Seguir</button>
    </form>
  </MarcoEntrada>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue'
import SelectorEstudios from '@/components/lau/SelectorEstudios.vue'

const router = useRouter()
const universidad = ref(null)
const carrera = ref(null)
const error = ref('')
function seguir() {
  error.value = !universidad.value ? 'Elegí tu universidad.' : !carrera.value ? 'Elegí tu carrera.' : ''
  if (error.value) return
  router.push({ path: '/register', query: { universidadId: universidad.value.id, universidadNombre: universidad.value.nombre, universidadDominio: universidad.value.dominio, carreraId: carrera.value.id, carreraNombre: carrera.value.nombre } })
}
</script>

<style src="../theme/entrada.css" scoped></style>
