<template>
  <div class="lau-campo">
    <label :for="id">{{ rotulo }}</label>
    <div class="clave"><input :id="id" class="lau-entrada" :type="ver ? 'text' : 'password'" :value="modelValue" :autocomplete="nueva ? 'new-password' : 'current-password'" :aria-invalid="Boolean(error)" :aria-describedby="error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined" required @input="$emit('update:modelValue', $event.target.value)" />
      <button type="button" class="lau-icono" :aria-label="ver ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="ver" @click="ver = !ver"><ion-icon :icon="ver ? eyeOffOutline : eyeOutline" aria-hidden="true" /></button></div>
    <p v-if="error" :id="`${id}-error`" class="lau-error">{{ error }}</p><p v-else-if="ayuda" :id="`${id}-ayuda`" class="lau-ayuda">{{ ayuda }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { eyeOffOutline, eyeOutline } from 'ionicons/icons'
defineProps({ modelValue: { type: String, default: '' }, id: { type: String, required: true }, rotulo: { type: String, default: 'Contraseña' }, nueva: Boolean, error: { type: String, default: '' }, ayuda: { type: String, default: '' } })
defineEmits(['update:modelValue'])
const ver = ref(false)
</script>

<style scoped>
.clave { position: relative; }
.clave input { padding-right: 54px; }
.clave .lau-icono { position: absolute; right: 4px; top: 2px; }
</style>
