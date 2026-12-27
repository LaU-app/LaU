<template>
  <div class="buscar">
    <input ref="campo" v-model="texto" class="lau-entrada" type="search" placeholder="Nombre o usuario" aria-label="Buscar persona por nombre o usuario" />
    <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
    <p v-else class="lau-ayuda" role="status">{{ cargando ? 'Buscando…' : texto.trim() ? (personas.length ? '' : 'No encontramos a nadie con ese nombre.') : personas.length ? 'Personas que seguís' : 'Escribí un nombre para empezar.' }}</p>
    <ul><li v-for="p in personas" :key="p.id"><button type="button" @click="$emit('elegir', p)"><Retrato :user="p" :lado="44" /><span><strong>{{ p.name }}</strong><small>@{{ p.username }}</small></span></button></li></ul>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import Retrato from './Retrato.vue'
import foro from '@/services/foroService'
import { followersService } from '@/services/followersService'
import { useSesion } from '@/utils/useSesion'

defineEmits(['elegir'])
const sesion = useSesion()
const texto = ref('')
const personas = ref([])
const cargando = ref(false)
const error = ref('')
const campo = ref(null)
let espera = null
let control = null
let seguidos = []

watch(texto, (t) => {
  clearTimeout(espera)
  control?.abort()
  error.value = ''
  if (!t.trim()) { personas.value = seguidos; cargando.value = false; return }
  cargando.value = true
  espera = setTimeout(async () => {
    const mio = (control = new AbortController())
    try {
      const { data } = await foro.personas({ search: t.trim() }, mio.signal)
      if (mio === control) personas.value = data.filter((p) => p.id !== sesion.user?.id)
    } catch (e) {
      if (mio === control && !mio.signal.aborted) error.value = e.message
    } finally {
      if (mio === control) cargando.value = false
    }
  }, 250)
})
onMounted(async () => {
  setTimeout(() => campo.value?.focus(), 300)
  const r = await followersService.getFollowing(sesion.user.id)
  const d = r.data?.data?.data ?? r.data?.data ?? r.data ?? []
  seguidos = Array.isArray(d) ? d : []
  if (!texto.value) personas.value = seguidos
})
</script>

<style scoped>
ul { margin: 8px -8px 0; padding: 0; list-style: none; }
button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 60px; padding: 6px 8px; border: 0; border-radius: var(--lau-r-1); background: none; color: var(--lau-tinta); text-align: left; line-height: 1.3; cursor: pointer; }
button span:last-child { display: grid; min-width: 0; overflow-wrap: anywhere; }
small { color: var(--lau-tinta-2); font-size: 0.9375rem; }
@media (hover: hover) { button:hover { background: var(--lau-superficie-2); } }
</style>
