<template>
  <DialogoLau v-if="isOpen" ref="dialogo" titulo="Buscar música" :ancho="520" @cerrar="$emit('close')">
    <div class="musica">
      <input ref="campo" v-model="texto" class="lau-entrada" type="search" placeholder="Canción o artista" aria-label="Buscar canción o artista" />
      <div v-if="!texto.trim()" class="musica__generos"><p class="lau-ayuda">O empezá por un género</p><button v-for="g in generos" :key="g" type="button" class="lau-chip" @click="porGenero(g)">{{ g }}</button></div>
      <p v-if="b.error" class="lau-error" role="alert">No pudimos buscar música. <button type="button" class="lau-boton lau-boton--texto" @click="reintentar">Reintentar</button></p>
      <p v-else class="lau-ayuda" role="status">{{ b.estado === 'cargando' ? 'Buscando…' : b.estado === 'listo' && !b.items.length ? 'No encontramos esa canción.' : '' }}</p>
      <ul>
        <li v-for="t in b.items" :key="t.trackId"><button type="button" @click="elegir(t)"><img :src="t.artworkUrl100" alt="" width="52" height="52" loading="lazy" /><span><strong>{{ t.trackName }}</strong><small>{{ t.artistName }}</small></span></button></li>
      </ul>
    </div>
  </DialogoLau>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import DialogoLau from './lau/DialogoLau.vue'
import musicService from '@/services/musicService'
import { crearBusqueda } from '@/utils/useBusqueda'

defineProps({ isOpen: Boolean })
const emit = defineEmits(['close', 'select'])
const generos = ['Pop', 'Rock', 'Reggaeton', 'Latin', 'Electronic', 'Jazz']
const texto = ref('')
const campo = ref(null)
const dialogo = ref(null)
let genero = null

const { b, pedir, limpiar, reintentar } = crearBusqueda(async (q) => {
  const r = genero === q ? await musicService.searchByGenre(q, 20) : await musicService.searchTracks(q, 30)
  if (!r.success) throw new Error(r.error || 'sin respuesta')
  return { data: r.data.map((t) => ({ ...t, id: t.trackId })), hayMas: false }
}, { espera: 400 })

watch(texto, (t) => (t.trim().length > 1 ? pedir(t.trim(), { ya: genero === t }) : limpiar()))
function porGenero(g) {
  genero = g
  texto.value = g
}
function elegir(t) {
  emit('select', t)
  dialogo.value.cerrar()
}
onMounted(() => setTimeout(() => campo.value?.focus(), 300))
</script>

<style scoped>
.musica__generos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.musica__generos p { flex-basis: 100%; margin: 0; }
ul { margin: 6px -8px 0; padding: 0; list-style: none; }
button:not(.lau-chip):not(.lau-boton) { display: flex; align-items: center; gap: 12px; width: 100%; padding: 6px 8px; border: 0; border-radius: var(--lau-r-1); background: none; color: var(--lau-tinta); text-align: left; line-height: 1.3; cursor: pointer; }
img { border-radius: 9px; background: var(--lau-musica-suave); }
li span { display: grid; min-width: 0; overflow-wrap: anywhere; }
small { color: var(--lau-tinta-2); font-size: 0.9375rem; }
@media (hover: hover) { li button:hover { background: var(--lau-musica-suave) !important; } }
</style>
