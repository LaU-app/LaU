<template>
  <MarcoEntrada fondo="estudio" titulo="Qué bueno verte" texto="Entrá y seguí donde quedaste." volver-a @volver="router.push('/welcome')">
    <form class="formulario" novalidate @submit.prevent="entrar">
      <p v-if="error" class="lau-error formulario__error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>
      <label class="lau-campo"><span class="lau-campo__rotulo">Correo</span><input ref="correo" v-model.trim="f.email" class="lau-entrada" type="email" inputmode="email" autocomplete="username" autocapitalize="none" :aria-invalid="invalido" placeholder="nombre@universidad.edu.sv" required /></label>
      <CampoClave id="clave" v-model="f.password" />
      <div class="formulario__fila"><label class="recordar"><input v-model="recordar" type="checkbox" />Recordarme</label><router-link :to="{ path: '/recuperar', query: f.email ? { correo: f.email } : {} }">Olvidé mi contraseña</router-link></div>
      <button type="submit" class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="cargando">{{ cargando ? 'Entrando…' : 'Entrar' }}</button>
    </form>
    <p class="separa"><span>o entrá con</span></p>
    <Proveedores />
    <p class="pie">¿Primera vez aquí? <router-link to="/register">Creá tu cuenta</router-link></p>
  </MarcoEntrada>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'
import { Capacitor } from '@capacitor/core'
import CampoClave from '@/components/lau/CampoClave.vue'
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue'
import Proveedores from '@/components/lau/Proveedores.vue'
import { AuthService } from '@/services/auth'
import { destinoSeguro } from '@/utils/destino'

const route = useRoute()
const router = useRouter()
const f = reactive({ email: String(route.query.correo ?? ''), password: '' })
const recordar = ref(Capacitor.isNativePlatform())
const cargando = ref(false)
const error = ref('')
const invalido = ref(false)
const correo = ref(null)

async function entrar() {
  error.value = ''
  invalido.value = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)
  if (invalido.value || !f.password) {
    error.value = invalido.value ? 'Escribí un correo válido.' : 'Escribí tu contraseña.'
    if (invalido.value) correo.value.focus()
    return
  }
  cargando.value = true
  try {
    await AuthService.login({ ...f }, recordar.value)
    router.replace(destinoSeguro(route.query.siguiente))
  } catch (e) {
    error.value = !e.response ? 'No hay conexión con LaU. Revisá tu internet y probá de nuevo.' : e.response.status === 401 ? 'El correo o la contraseña no coinciden.' : e.response.status >= 500 ? 'LaU tuvo un problema. Probá en unos minutos.' : e.response.data?.message || 'No pudimos entrar. Probá de nuevo.'
  } finally {
    cargando.value = false
  }
}
onMounted(() => localStorage.removeItem('flujo_registro_social'))
</script>

<style src="../theme/entrada.css" scoped></style>
