<template>
  <MarcoEntrada ref="marco" fondo="estudio" :paso="enviado ? 2 : 1" :titulo="enviado ? 'Revisá tu correo' : 'Recuperá tu cuenta'" :texto="enviado ? `Si ${f.email} tiene cuenta, te mandamos un código de 6 números. Vence en 15 minutos.` : 'Te mandamos un código para poner una contraseña nueva.'" volver-a @volver="enviado ? (enviado = false) : AuthService.isAuthenticated() ? router.back() : router.push('/login')">
    <form class="formulario" novalidate @submit.prevent="enviado ? cambiar() : pedir()">
      <p v-if="error" class="lau-error formulario__error" role="alert">{{ error }}</p>
      <label v-if="!enviado" class="lau-campo"><span class="lau-campo__rotulo">Correo</span><input v-model.trim="f.email" class="lau-entrada" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required /></label>
      <template v-else>
        <label class="lau-campo"><span class="lau-campo__rotulo">Código</span><input v-model.trim="f.codigo" class="lau-entrada codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required /></label>
        <CampoClave id="clave-nueva" v-model="f.password" rotulo="Contraseña nueva" nueva ayuda="Al menos 8 caracteres. Se cierran tus otras sesiones." />
      </template>
      <button type="submit" class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="cargando">{{ cargando ? 'Un momento…' : enviado ? 'Cambiar contraseña' : 'Mandar código' }}</button>
      <button v-if="enviado" type="button" class="lau-boton lau-boton--texto" :disabled="cargando || espera > 0" @click="pedir">{{ espera > 0 ? `Pedir otro código en ${espera} s` : 'Pedir otro código' }}</button>
    </form>
  </MarcoEntrada>
</template>

<script setup>
import { nextTick, onBeforeUnmount, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CampoClave from '@/components/lau/CampoClave.vue'
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue'
import { AuthService } from '@/services/auth'
import foro from '@/services/foroService'
import { avisar } from '@/utils/useAvisos'

const route = useRoute()
const router = useRouter()
const marco = ref(null)
const f = reactive({ email: String(route.query.correo ?? ''), codigo: '', password: '' })
const enviado = ref(false)
const cargando = ref(false)
const error = ref('')
const espera = ref(0)
let reloj = null

async function conCarga(accion) {
  if (cargando.value) return
  cargando.value = true
  error.value = ''
  try {
    await accion()
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
  }
}
const pedir = () => conCarga(async () => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) throw new Error('Escribí un correo válido.')
  await foro.recuperar(f.email)
  enviado.value = true
  espera.value = 45
  clearInterval(reloj)
  reloj = setInterval(() => --espera.value <= 0 && clearInterval(reloj), 1000)
  nextTick(() => marco.value?.enfocar())
})
const cambiar = () => conCarga(async () => {
  if (!/^\d{6}$/.test(f.codigo)) throw new Error('El código tiene 6 números.')
  if (f.password.length < 8) throw new Error('La contraseña necesita al menos 8 caracteres.')
  await foro.restablecer({ ...f, password_confirmation: f.password })
  if (AuthService.isAuthenticated()) await AuthService.logout() // la contraseña nueva cierra todas las sesiones
  router.replace({ path: '/login', query: { correo: f.email } })
  avisar('Contraseña cambiada. Ya podés entrar.')
})
onBeforeUnmount(() => clearInterval(reloj))
</script>

<style src="../theme/entrada.css" scoped></style>
<style scoped>
.codigo { font-size: 1.5rem; letter-spacing: 0.3em; font-variant-numeric: tabular-nums; }
</style>
