<template>
  <DialogoLau ref="dialogo" :titulo="clase === 'seguidores' ? 'Seguidores' : 'Siguiendo'" :ancho="460" @cerrar="$emit('cerrar')">
    <p v-if="cargando" role="status">Cargando…</p>
    <EstadoVacio v-else-if="error" titulo="No cargó la lista" :texto="error" accion="Reintentar" @accion="cargar" />
    <EstadoVacio v-else-if="!personas.length" :titulo="clase === 'seguidores' ? 'Todavía sin seguidores' : 'No sigue a nadie todavía'" />
    <ul v-else class="lista-personas"><li v-for="p in personas" :key="p.id"><router-link :to="rutaPerfil(p)" @click="dialogo.cerrar()"><Retrato :user="p" :lado="44" /><span><strong>{{ p.name }}</strong><small>@{{ p.username }}</small></span></router-link></li></ul>
  </DialogoLau>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import DialogoLau from './DialogoLau.vue'
import EstadoVacio from './EstadoVacio.vue'
import Retrato from './Retrato.vue'
import { followersService } from '@/services/followersService'
import { rutaPerfil } from '@/utils/usuario'

const props = defineProps({ usuario: { type: Object, required: true }, clase: { type: String, required: true } })
defineEmits(['cerrar'])
const dialogo = ref(null)
const personas = ref([])
const cargando = ref(true)
const error = ref('')
async function cargar() {
  cargando.value = true
  error.value = ''
  const r = await (props.clase === 'seguidores' ? followersService.getFollowers(props.usuario.id) : followersService.getFollowing(props.usuario.id))
  const datos = r.data?.data?.data ?? r.data?.data ?? r.data ?? []
  personas.value = Array.isArray(datos) ? datos : []
  if (!r.success) error.value = r.error || 'Probá de nuevo.'
  cargando.value = false
}
onMounted(cargar)
</script>

<style scoped>
.lista-personas { margin: -8px; padding: 0; list-style: none; }
a { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 6px 8px; border-radius: var(--lau-r-1); color: var(--lau-tinta); text-decoration: none; line-height: 1.3; }
a > span:last-child { display: grid; min-width: 0; overflow-wrap: anywhere; }
small { color: var(--lau-tinta-2); font-size: 0.9375rem; }
@media (hover: hover) { a:hover { background: var(--lau-superficie-2); } }
</style>
