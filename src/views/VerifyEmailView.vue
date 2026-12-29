<template>
  <MarcoEntrada
    ref="marco"
    fondo="estudio"
    :paso="enviado ? 2 : 1"
    :titulo="enviado ? 'Revisá tu correo' : 'Verificá tu correo'"
    :texto="
      enviado
        ? `Si ${correo || 'tu cuenta'} es válida, te mandamos un código de 6 números.`
        : 'Te mandamos un código de 6 números para confirmar tu cuenta.'
    "
    volver-a
    @volver="cerrarYSalir"
  >
    <form class="formulario" novalidate @submit.prevent="verificar">
      <p v-if="error" class="lau-error formulario__error" role="alert">{{ error }}</p>

      <label class="lau-campo">
        <span class="lau-campo__rotulo">Código</span>
        <input
          v-model.trim="codigo"
          class="lau-entrada codigo"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          placeholder="000000"
          :disabled="cargando"
          @input="alEscribirCodigo"
        />
      </label>

      <button
        type="submit"
        class="lau-boton lau-boton--primario lau-boton--ancho"
        :disabled="cargando || codigo.length < 6"
      >
        {{ cargando ? 'Verificando…' : 'Verificar correo' }}
      </button>

      <button
        type="button"
        class="lau-boton lau-boton--texto"
        :disabled="cargando || enviando || espera > 0"
        @click="enviarCodigo(true)"
      >
        {{
          enviando
            ? 'Enviando…'
            : espera > 0
              ? `Pedir otro código en ${espera} s`
              : 'Pedir otro código'
        }}
      </button>

      <div class="soporte">
        <button
          type="button"
          class="lau-boton lau-boton--texto soporte__toggle"
          @click="mostrarReporte = !mostrarReporte"
        >
          {{ mostrarReporte ? 'Ocultar reporte' : '¿No podés verificar tu correo?' }}
        </button>

        <div v-if="mostrarReporte" class="soporte__caja">
          <label class="lau-campo">
            <span class="lau-campo__rotulo">Contanos qué pasa</span>
            <textarea
              v-model="reporte"
              class="lau-entrada soporte__textarea"
              rows="3"
              maxlength="500"
              placeholder="Ej. ya no tengo acceso a ese correo..."
            />
          </label>
          <button
            type="button"
            class="lau-boton lau-boton--ancho"
            :disabled="reporte.trim().length < 10"
            @click="enviarReporte"
          >
            Enviar reporte
          </button>
        </div>
      </div>

      <button
        type="button"
        class="lau-boton lau-boton--texto"
        :disabled="saliendo"
        @click="cerrarYSalir"
      >
        {{ saliendo ? 'Saliendo…' : 'Cerrar sesión' }}
      </button>
    </form>
  </MarcoEntrada>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { onIonViewWillEnter } from '@ionic/vue'
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue'
import api from '@/services/api'
import { AuthService } from '@/services/auth'
import { avisar } from '@/utils/useAvisos'

const route = useRoute()
const router = useRouter()

const marco = ref(null)
const correo = ref('')
const codigo = ref('')
const enviado = ref(false)
const cargando = ref(false)
const enviando = ref(false)
const saliendo = ref(false)
const error = ref('')
const espera = ref(0)
const mostrarReporte = ref(false)
const reporte = ref('')

let reloj = null

function iniciarEspera(segundos) {
  clearInterval(reloj)
  espera.value = Math.max(0, Number(segundos) || 0)
  if (!espera.value) return
  reloj = setInterval(() => {
    espera.value -= 1
    if (espera.value <= 0) clearInterval(reloj)
  }, 1000)
}

function obtenerCorreo() {
  try {
    const u =
      AuthService.getUser?.() ||
      JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null')
    return u?.email || ''
  } catch {
    return ''
  }
}

function alEscribirCodigo(e) {
  codigo.value = e.target.value.replace(/\D/g, '').slice(0, 6)
  error.value = ''
}

async function enviarCodigo(mostrarAviso = true) {
  if (enviando.value) return
  enviando.value = true
  error.value = ''
  try {
    const res = await api.sendEmailCode()
    if (res.data?.verified) {
      router.replace('/tabs/tab1')
      return
    }
    enviado.value = true
    iniciarEspera(res.data?.resend_after || 45)
    if (mostrarAviso) avisar('Te mandamos un código nuevo.')
    await nextTick()
    marco.value?.enfocar?.()
  } catch (e) {
    const data = e.response?.data
    if (e.response?.status === 429 && data?.retry_after) {
      enviado.value = true
      iniciarEspera(data.retry_after)
    }
    error.value = data?.message || e.message || 'No pudimos enviar el código.'
  } finally {
    enviando.value = false
  }
}

async function verificar() {
  if (cargando.value) return
  error.value = ''
  if (!/^\d{6}$/.test(codigo.value)) {
    error.value = 'El código tiene 6 números.'
    return
  }

  cargando.value = true
  try {
    const res = await api.verifyEmailCode(codigo.value)
    if (res.data?.user) {
      const recordar = localStorage.getItem('remember_me') === 'true'
      AuthService.setUser({ ...AuthService.getUser(), ...res.data.user }, recordar)
    }
    avisar('Correo verificado. Ya podés usar LaU.')
    router.replace('/tabs/tab1')
  } catch (e) {
    const data = e.response?.data
    error.value = data?.errors?.code?.[0] || data?.message || 'El código no es válido.'
    if (data?.attempts_remaining !== undefined) {
      error.value += ` (${data.attempts_remaining} intentos restantes)`
    }
    if (data?.expired) iniciarEspera(0)
  } finally {
    cargando.value = false
  }
}

async function enviarReporte() {
  mostrarReporte.value = false
  reporte.value = ''
  avisar('Reporte enviado. Revisaremos tu caso.')
}

async function cerrarYSalir() {
  if (saliendo.value) return
  saliendo.value = true
  try {
    if (AuthService.logout) await AuthService.logout()
  } catch {
    // Limpieza local si falla el cierre remoto
  } finally {
    localStorage.removeItem('auth_token')
    sessionStorage.removeItem('auth_token')
    saliendo.value = false
    router.replace('/welcome')
  }
}

onIonViewWillEnter(async () => {
  codigo.value = ''
  error.value = ''
  correo.value = obtenerCorreo()

  if (route.query.sent === '1') {
    enviado.value = true
    iniciarEspera(45)
  } else {
    await enviarCodigo(false)
  }
})

onBeforeUnmount(() => clearInterval(reloj))
</script>

<style src="../theme/entrada.css" scoped></style>
<style scoped>
.codigo {
  font-size: 1.5rem;
  letter-spacing: 0.3em;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.soporte {
  display: grid;
  gap: 8px;
  margin-top: 4px;
}

.soporte__caja {
  display: grid;
  gap: 10px;
}

.soporte__textarea {
  resize: vertical;
  min-height: 84px;
}
</style>
