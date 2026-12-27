<template>
  <div class="proveedores">
    <button v-for="p in proveedores" :key="p.id" type="button" class="lau-boton lau-boton--borde" :disabled="Boolean(abriendo)" @click="entrar(p.id)"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" v-html="p.marca" />{{ abriendo === p.id ? 'Abriendo…' : p.texto }}</button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import oauthService from '@/services/oauthServices'

const emit = defineEmits(['antes'])
const abriendo = ref('')
// Marcas de Google y Microsoft (contenido fijo, no de usuarios)
const proveedores = [
  { id: 'google', texto: 'Google', marca: '<path fill="#4285F4" d="M19.600 10.230c0-.680-.060-1.360-.180-2.010H10v3.800h5.380a4.600 4.600 0 0 1-2 3.020v2.500h3.230c1.890-1.740 2.990-4.300 2.990-7.310z"/><path fill="#34A853" d="M10 20c2.700 0 4.960-.900 6.620-2.420l-3.230-2.500c-.900.600-2.040.950-3.390.950-2.600 0-4.810-1.760-5.600-4.120H1.060v2.580A10 10 0 0 0 10 20z"/><path fill="#FBBC05" d="M4.400 11.910a6 6 0 0 1 0-3.820V5.510H1.060a10 10 0 0 0 0 8.980z"/><path fill="#EA4335" d="M10 3.980c1.470 0 2.790.500 3.820 1.500l2.870-2.870A10 10 0 0 0 1.060 5.510L4.400 8.090C5.190 5.730 7.400 3.980 10 3.980z"/>' },
  { id: 'microsoft', texto: 'Microsoft', marca: '<path fill="#F25022" d="M1 1h8.500v8.500H1z"/><path fill="#7FBA00" d="M10.500 1H19v8.500h-8.500z"/><path fill="#00A4EF" d="M1 10.500h8.500V19H1z"/><path fill="#FFB900" d="M10.500 10.500H19V19h-8.500z"/>' },
]
function entrar(id) {
  emit('antes', id)
  abriendo.value = id
  oauthService.login(id)
  setTimeout(() => (abriendo.value = ''), 6000)
}
</script>

<style scoped>
.proveedores .lau-boton { background: #fff; color: #1b1626; }
.proveedores { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
@media (max-width: 339px) { .proveedores { grid-template-columns: 1fr; } }
</style>
