<template>
 <div class="adjunto">
  <button
    v-if="post.tipo === 'imagen' && post.imagen_url"
    type="button"
    class="foto"
    :class="{ 'foto--completa': completo }"
    :aria-label="`Ver la imagen de ${post.user?.name || 'este hilo'}`"
    @click.stop="abrirVisor"
  >
    <img
      v-if="!fallo"
      :src="getFullImageUrl(completo ? post.imagen_url : post.imagen_mini_url || post.imagen_url)"
      alt=""
      loading="lazy"
      decoding="async"
      @error="fallo = true"
    />
    <span v-else class="foto__falla">No pudimos cargar esta imagen</span>
  </button>

  <button
    v-else-if="post.tipo === 'archivo' && post.archivo_url"
    type="button"
    class="archivo"
    @click.stop="openNativeFile(post.archivo_url, nombreArchivo(post.archivo))"
  >
    <span class="archivo__tipo" aria-hidden="true">{{ extension(post.archivo) }}</span>
    <span class="archivo__nombre">{{ nombreArchivo(post.archivo) }}</span>
    <ion-icon :icon="downloadOutline" aria-hidden="true" /><span class="solo-lector">Abrir archivo</span>
  </button>

  <TarjetaMusica v-else-if="post.tipo === 'musica'" :post="post" />

  <!-- Sin v-if="visor": Ionic controla la montura/animación con :is-open -->
  <FullScreenImageViewer
    v-if="post.tipo === 'imagen' && post.imagen_url"
    :is-open="visor"
    :image-url="visorUrl"
    @close="cerrarVisor"
  />
 </div>
</template>

<script setup>
import { ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { downloadOutline } from 'ionicons/icons'
import TarjetaMusica from './TarjetaMusica.vue'
import FullScreenImageViewer from '@/components/FullScreenImageViewer.vue'
import { getFullImageUrl } from '@/utils/imageUtils'
import { extension, nombreArchivo } from '@/utils/formato'
import { openNativeFile } from '@/services/FileService'

const props = defineProps({ post: { type: Object, required: true }, completo: Boolean })
const visor = ref(false)
const visorUrl = ref('')
const fallo = ref(false)

const abrirVisor = () => {
  visorUrl.value = getFullImageUrl(props.post.imagen_url)
  visor.value = true
}

const cerrarVisor = () => {
  visor.value = false
}
</script>


<style scoped>
.foto { display: block; width: 100%; aspect-ratio: 16 / 10; padding: 0; border: 0; border-radius: var(--lau-r-2); overflow: hidden; background: var(--lau-superficie-2); cursor: zoom-in; }
.foto img { width: 100%; height: 100%; object-fit: cover; }
.foto--completa { aspect-ratio: 4 / 3; max-height: 68vh; }
.foto--completa img { object-fit: contain; }
.foto__falla { color: var(--lau-tinta-2); }
.archivo { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 60px; padding: 8px 14px 8px 8px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); background: var(--lau-superficie); color: var(--lau-tinta); text-align: left; cursor: pointer; }
.archivo__tipo { display: grid; place-items: center; flex: none; width: 48px; height: 44px; border-radius: 9px; background: var(--lau-archivo-suave); color: var(--lau-archivo-texto); font-weight: 750; font-size: 0.8125rem; }
.archivo__nombre { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; line-height: 1.3; }
.archivo ion-icon { flex: none; font-size: 1.375rem; color: var(--lau-archivo-texto); }
</style>
