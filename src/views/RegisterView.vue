<template>
  <MarcoEntrada ref="marco" :fondo="paso === 'rol' ? 'marca' : 'equipo'" :paso="numero" :pasos="orden.length" :titulo="pantalla.titulo" :texto="pantalla.texto" volver-a @volver="atras">
    <template v-if="paso === 'rol'">
      <div class="roles" role="group" aria-label="Tu perfil actual">
        <button v-for="r in roles" :key="r.id" type="button" :aria-pressed="rol === r.id" :data-rol="r.id" @click="elegirRol(r.id)"><strong>{{ r.texto }}</strong><small>{{ r.nota }}</small></button>
      </div>
      <p class="pie">¿Ya tenés cuenta? <router-link to="/login">Entrá</router-link></p>
    </template>

    <form v-else class="formulario" novalidate @submit.prevent="seguir">
      <p v-if="error" class="lau-error formulario__error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>

      <template v-if="paso === 'datos'">
        <label class="lau-campo"><span class="lau-campo__rotulo">Nombre</span><input v-model="f.name" class="lau-entrada" type="text" autocomplete="name" maxlength="255" :aria-invalid="falla === 'name'" data-campo="name" /></label>
        <label class="lau-campo"><span class="lau-campo__rotulo">Usuario</span><input v-model.trim="f.username" class="lau-entrada" type="text" autocomplete="username" autocapitalize="none" maxlength="15" :aria-invalid="falla === 'username'" aria-describedby="ayuda-usuario" data-campo="username" /><span id="ayuda-usuario" class="lau-ayuda">Hasta 15 letras, números o guiones bajos.</span></label>
        <label class="lau-campo"><span class="lau-campo__rotulo">{{ rol === 'aspirante' ? 'Correo' : 'Correo de tu universidad' }}</span><input v-model.trim="f.email" class="lau-entrada" type="email" inputmode="email" autocomplete="email" autocapitalize="none" :readonly="esSocial" :aria-invalid="falla === 'email'" :placeholder="rol === 'aspirante' ? 'nombre@correo.com' : 'nombre@universidad.edu.sv'" aria-describedby="ayuda-correo" data-campo="email" /><span id="ayuda-correo" class="lau-ayuda">{{ rol === 'aspirante' ? 'Los correos .edu.sv son para estudiantes y egresados.' : 'Así sabemos a qué campus pertenecés.' }}</span></label>
      </template>
      <CampoClave v-else-if="paso === 'clave'" id="clave-nueva" v-model="f.password" nueva ayuda="Al menos 8 caracteres." data-campo="password" />
      <SelectorEstudios v-else v-model:universidad="universidad" v-model:carrera="carrera" :con-universidad="rol !== 'aspirante'" :fija="fija" :opcional="rol === 'aspirante'" />

      <button type="submit" class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="cargando">{{ cargando ? (paso === 'estudios' ? 'Creando tu cuenta…' : 'Revisando…') : paso === 'estudios' ? 'Crear cuenta' : 'Siguiente' }}</button>
    </form>
    <template v-if="paso === 'datos' && !esSocial"><p class="separa"><span>o continuá con</span></p><Proveedores @antes="recordarRol" /></template>
  </MarcoEntrada>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'
import CampoClave from '@/components/lau/CampoClave.vue'
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue'
import Proveedores from '@/components/lau/Proveedores.vue'
import SelectorEstudios from '@/components/lau/SelectorEstudios.vue'
import api from '@/services/api'
import { AuthService } from '@/services/auth'
import { UniversidadService } from '@/services/universidad'
import { avisar } from '@/utils/useAvisos'

const roles = [
  { id: 'aspirante', texto: 'Aspirante', nota: 'Voy a entrar pronto' },
  { id: 'estudiante', texto: 'Estudiante', nota: 'Tengo correo institucional' },
  { id: 'egresado', texto: 'Egresado', nota: 'Ya terminé la carrera' },
]
const route = useRoute()
const router = useRouter()
const marco = ref(null)
const paso = ref('rol')
const rol = ref('')
const f = reactive({ name: '', username: '', email: '', password: '' })
const universidad = ref(null)
const carrera = ref(null)
const fija = ref(false)
const social = reactive({ token: null, proveedor: null })
const esSocial = computed(() => Boolean(social.token))
const cargando = ref(false)
const error = ref('')
const falla = ref('')

// Con Google o Microsoft no hace falta contraseña
const orden = computed(() => ['rol', 'datos', ...(esSocial.value ? [] : ['clave']), 'estudios'])
const numero = computed(() => orden.value.indexOf(paso.value) + 1)
const pantalla = computed(() => ({
  rol: { titulo: '¿Cuál es tu perfil actual?', texto: '' },
  clave: { titulo: 'Protegé tu cuenta', texto: 'Una contraseña que solo vos sepás.' },
  datos: { titulo: 'Contanos quién sos', texto: esSocial.value ? 'Ya tenemos tu correo. Elegí cómo te van a encontrar.' : 'Así te van a reconocer en el foro.' },
  estudios: { titulo: rol.value === 'aspirante' ? '¿Qué te gustaría estudiar?' : '¿Qué estudiás?', texto: 'Lo usamos para mostrarte tu campus. Después podés ocultarlo de tu perfil.' },
})[paso.value])

function ir(n) {
  paso.value = n
  error.value = falla.value = ''
  nextTick(() => marco.value?.enfocar())
}
function atras() {
  if (numero.value > 1 && !(esSocial.value && paso.value === 'datos')) ir(orden.value[numero.value - 2])
  else router.push('/welcome')
}
const elegirRol = (id) => {
  rol.value = id
  ir('datos')
}
function marcar(campo, mensaje) {
  falla.value = campo
  error.value = mensaje
  nextTick(() => document.querySelector(`[data-campo="${campo}"]:is(input), [data-campo="${campo}"] input`)?.focus())
  return false
}
// AuthCallback lee estas claves cuando el proveedor devuelve a la persona
function recordarRol() {
  localStorage.setItem('flujo_registro_social', 'true')
  localStorage.setItem('rol_registro_social', rol.value || 'aspirante')
}

const disponible = async (consulta) => {
  try {
    return (await consulta).data.available !== false
  } catch {
    return true // si la consulta falla, decide el registro final
  }
}
async function revisarDatos() {
  if (!f.name.trim()) return marcar('name', 'Escribí tu nombre.')
  if (!/^[a-zA-Z0-9_]{1,15}$/.test(f.username)) return marcar('username', f.username ? 'El usuario solo admite letras, números y guiones bajos (hasta 15).' : 'Elegí un nombre de usuario.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return marcar('email', 'Escribí un correo válido.')
  const institucional = f.email.toLowerCase().endsWith('.edu.sv')
  if (rol.value === 'aspirante' && institucional && !esSocial.value) return marcar('email', 'Ese correo es institucional. Volvé y elegí que ya estudiás o egresaste.')
  const [usuarioLibre, correoLibre] = await Promise.all([disponible(api.checkUsernameAvailability(f.username)), esSocial.value ? true : disponible(api.checkEmailAvailability(f.email))])
  if (!usuarioLibre) return marcar('username', `«${f.username}» ya está en uso. Probá con otro.`)
  if (!correoLibre) return marcar('email', 'Ese correo ya tiene cuenta. Podés entrar o recuperar tu contraseña.')
  return true
}
async function reconocerUniversidad() {
  if (fija.value || rol.value === 'aspirante') return
  const dominio = f.email.split('@')[1]?.toLowerCase()
  const lista = await UniversidadService.getUniversidades().then((r) => r.data ?? r).catch(() => [])
  const mia = lista.find((u) => u.dominio?.toLowerCase() === dominio)
  if (mia) {
    if (universidad.value?.id !== mia.id) carrera.value = null
    universidad.value = mia
    fija.value = true
  }
}

async function seguir() {
  if (cargando.value) return
  error.value = falla.value = ''
  if (paso.value === 'clave') return f.password.length < 8 ? marcar('password', 'La contraseña necesita al menos 8 caracteres.') : ir('estudios')
  cargando.value = true
  try {
    if (paso.value === 'datos') {
      if (await revisarDatos()) {
        await reconocerUniversidad()
        ir(esSocial.value ? 'estudios' : 'clave')
      }
      return
    }
    if (rol.value !== 'aspirante' && (!universidad.value || !carrera.value)) {
      error.value = 'Elegí tu universidad y tu carrera.'
      return
    }
    if (rol.value !== 'aspirante' && !esSocial.value && universidad.value.dominio && !f.email.toLowerCase().endsWith(universidad.value.dominio.toLowerCase())) {
      ir('datos')
      marcar('email', `${universidad.value.nombre} usa correos ${universidad.value.dominio}.`)
      return
    }
    await crear()
  } finally {
    cargando.value = false
  }
}

async function crear() {
  const estudios = { ...(carrera.value ? { carrera_id: carrera.value.id } : {}), ...(rol.value !== 'aspirante' && universidad.value ? { universidad_id: universidad.value.id } : {}) }
  try {
    if (esSocial.value) await AuthService.socialLogin(social.proveedor, social.token, { name: f.name.trim(), username: f.username, ...estudios })
    else {
      const r = await AuthService.register({ name: f.name.trim(), username: f.username, email: f.email, password: f.password, password_confirmation: f.password, role: rol.value, ...estudios })
      if (r?.token) {
        AuthService.setToken(r.token, true)
        if (r.user) AuthService.setUser(r.user, true)
      } else await AuthService.login({ email: f.email, password: f.password }, true)
    }
    await router.replace('/tabs/tab1')
    avisar('Tu cuenta está lista. Bienvenida la primera pregunta.')
  } catch (e) {
    const errores = e.response?.data?.errors ?? {}
    const primero = (c) => [].concat(errores[c])[0]
    if (errores.username) { ir('datos'); marcar('username', /taken|en uso/.test(primero('username')) ? `«${f.username}» ya está en uso. Probá con otro.` : 'Ese usuario no es válido.') }
    else if (errores.email) { ir('datos'); marcar('email', /taken|registrado/.test(primero('email')) ? 'Ese correo ya tiene cuenta.' : primero('email')) }
    else if (errores.password) { ir('clave'); marcar('password', 'La contraseña no cumple los requisitos.') }
    else error.value = !e.response ? 'No hay conexión con LaU. Tus datos siguen aquí, probá de nuevo.' : primero('carrera_id') || primero('universidad_id') || (e.response.status < 500 && e.response.data?.message) || 'No pudimos crear tu cuenta. Probá de nuevo.'
  }
}

onMounted(async () => {
  // Vuelta desde Google o Microsoft (AuthCallback)
  const token = localStorage.getItem('social_temp_token')
  if (token) {
    Object.assign(social, { token, proveedor: localStorage.getItem('social_temp_provider') })
    Object.assign(f, { name: localStorage.getItem('social_temp_name') ?? '', email: localStorage.getItem('social_temp_email') ?? '' })
    const guardado = localStorage.getItem('rol_registro_social')
    const institucional = f.email.endsWith('.edu.sv')
    try {
      const reconocida = JSON.parse(localStorage.getItem('social_temp_universidad') ?? 'null')
      if (reconocida) { universidad.value = reconocida; fija.value = true }
    } catch { /* se elige a mano */ }
    rol.value = institucional || fija.value ? (guardado === 'egresado' ? 'egresado' : 'estudiante') : guardado || 'aspirante'
    ;['social_temp_token', 'social_temp_provider', 'social_temp_name', 'social_temp_email', 'social_temp_universidad', 'rol_registro_social', 'flujo_registro_social'].forEach((k) => localStorage.removeItem(k))
    paso.value = 'datos'
    return
  }
  // Vuelta desde /university-select
  const { universidadId, universidadNombre, universidadDominio, carreraId, carreraNombre } = route.query
  if (universidadId) {
    rol.value = 'estudiante'
    universidad.value = { id: Number(universidadId), nombre: universidadNombre, dominio: universidadDominio }
    if (carreraId) carrera.value = { id: Number(carreraId), nombre: carreraNombre }
    paso.value = 'datos'
  }
})
</script>

<style src="../theme/entrada.css" scoped></style>
