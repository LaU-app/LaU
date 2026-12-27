<template>
  <button ref="boton" type="button" class="lau-boton" :class="siguiendo ? 'lau-boton--borde' : 'lau-boton--primario'" :aria-pressed="siguiendo" :aria-label="`${siguiendo ? 'Siguiendo' : 'Seguir'}${nombre ? ` a ${nombre}` : ''}`" :disabled="enviando" @click.stop="alternar">
    <ion-icon v-if="siguiendo" :icon="checkmark" aria-hidden="true" />{{ siguiendo ? 'Siguiendo' : 'Seguir' }}
  </button>
</template>

<script setup>
import { ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { checkmark } from 'ionicons/icons'
import { followersService } from '@/services/followersService'
import { saltar } from '@/utils/movimiento'
import { estallar } from '@/utils/particulas'
import { avisar } from '@/utils/useAvisos'

const props = defineProps({ userId: { type: Number, required: true }, initialFollowStatus: Boolean, followersCount: { type: Number, default: 0 }, nombre: { type: String, default: '' } })
const emit = defineEmits(['follow', 'unfollow', 'update'])
const siguiendo = ref(props.initialFollowStatus)
const enviando = ref(false)
const boton = ref(null)
watch(() => props.initialFollowStatus, (v) => (siguiendo.value = v))

function aplicar(data) {
  siguiendo.value = data.is_following
  const detalle = { userId: props.userId, isFollowing: data.is_following, followersCount: data.followers_count ?? props.followersCount }
  emit(data.is_following ? 'follow' : 'unfollow', detalle)
  emit('update', detalle)
}

async function alternar() {
  if (enviando.value) return
  enviando.value = true
  const antes = siguiendo.value
  siguiendo.value = !antes
  saltar(boton.value, { transform: 'scale(0.84)', opacity: 1 })
  if (!antes) estallar(boton.value, { stickers: ['corazon'], cantidad: 10, fuerza: 0.7 })
  const r = antes ? await followersService.unfollowUser(props.userId) : await followersService.followUser(props.userId)
  if (r.success && typeof r.data?.is_following === 'boolean') aplicar(r.data)
  else {
    siguiendo.value = antes
    // La petición pudo guardarse aunque la respuesta fallara: manda el servidor
    const real = await followersService.checkFollowStatus(props.userId)
    if (real.success && typeof real.data?.is_following === 'boolean') aplicar(real.data)
    if (siguiendo.value === antes) avisar(r.error || 'No pudimos actualizar el seguimiento.', { error: true })
  }
  enviando.value = false
}
</script>
