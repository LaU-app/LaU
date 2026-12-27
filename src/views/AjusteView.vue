<template>
  <ion-page>
    <CabeceraPagina titulo="Ajustes" :volver="esMovil" respaldo="/tabs/perfil/me" />
    <ion-content>
      <div class="ajustes">
        <section v-asoma aria-labelledby="aj-cuenta"><h2 id="aj-cuenta" class="solo-lector">Tu cuenta</h2>
          <div class="lau-hoja">
            <router-link class="ajustes__cuenta" to="/tabs/perfil/me"><Retrato :user="sesion.user" :lado="60" /><span><strong>{{ sesion.user?.name }}</strong><small>{{ sesion.user?.email || `@${sesion.user?.username}` }}</small></span><ion-icon :icon="chevronForward" aria-hidden="true" /></router-link>
            <FilaAjuste :icono="createOutline" titulo="Editar perfil" nota="Nombre, intereses y estudios" to="/tabs/perfil/me?editar=datos" />
            <FilaAjuste :icono="happyOutline" titulo="Foto o avatar" nota="Recortá tu foto o armá tu avatar: pelo, cara y estilo" to="/tabs/perfil/me?editar=foto" />
            <FilaAjuste :icono="sparklesOutline" titulo="Decorar tu rincón" nota="Stickers, textos y tapa de tu perfil" to="/tabs/perfil/me?editar=rincon" />
          </div>
        </section>

        <section v-asoma aria-labelledby="aj-apariencia"><h2 id="aj-apariencia" class="lau-seccion">Apariencia</h2>
          <div class="lau-hoja">
            <div class="temas" role="radiogroup" aria-labelledby="aj-apariencia" @keydown="flechas">
              <button v-for="t in temas" :key="t.id" type="button" role="radio" :aria-checked="tema === t.id" :tabindex="tema === t.id ? 0 : -1" :data-tema="t.id" @click="cambiarTema(t.id, $event)">
                <span class="temas__muestra" :class="`es-${t.id}`" aria-hidden="true"><i /><i /><i /></span>{{ t.texto }}
              </button>
            </div>
            <FilaAjuste :icono="colorPaletteOutline" titulo="Modo Ambiente" nota="La música y las fotos tiñen el fondo con sus colores" :activo="isAmbientMode" @cambiar="toggleAmbientMode" />
            <FilaAjuste :icono="colorWandOutline" titulo="Menú de Cristal" :nota="refracta ? 'La barra y el reproductor refractan lo que pasa detrás' : 'La barra y el reproductor se vuelven translúcidos'" :activo="isGlassMode" @cambiar="toggleGlassMode" />
          </div>
          <p class="lau-ayuda">{{ tema === 'sistema' ? 'LaU sigue el tema de tu dispositivo.' : 'Se guarda en este dispositivo.' }}</p>
        </section>

        <section v-asoma aria-labelledby="aj-avisos"><h2 id="aj-avisos" class="lau-seccion">Notificaciones</h2>
          <div class="lau-hoja">
            <FilaAjuste v-if="pushDisponible" :icono="notificationsOutline" titulo="Notificaciones push" nota="Cuando te respondan, te escriban o te sigan" :activo="push" :ocupado="cambiandoPush" @cambiar="alternarPush" />
            <FilaAjuste :icono="mailUnreadOutline" titulo="Ver tus avisos" :nota="pushDisponible ? 'Todo lo que pasó con tus hilos' : 'En la web te esperan aquí. Las push llegan a la app del teléfono.'" to="/tabs/notifications" />
          </div>
        </section>

        <section v-asoma aria-labelledby="aj-privacidad"><h2 id="aj-privacidad" class="lau-seccion">Privacidad y seguridad</h2>
          <div class="lau-hoja">
            <FilaAjuste :icono="keyOutline" titulo="Cambiar contraseña" nota="Te mandamos un código al correo" :to="{ path: '/recuperar', query: { correo: sesion.user?.email } }" />
            <template v-if="ficha">
              <FilaAjuste :icono="schoolOutline" titulo="Mostrar mi universidad" :activo="!ficha.oculta_universidad" :ocupado="guardando === 'oculta_universidad'" @cambiar="(e) => mostrar('oculta_universidad', e)" />
              <FilaAjuste :icono="bookOutline" titulo="Mostrar mi carrera" :activo="!ficha.oculta_carrera" :ocupado="guardando === 'oculta_carrera'" @cambiar="(e) => mostrar('oculta_carrera', e)" />
            </template>
          </div>
        </section>

        <section v-if="plataforma !== 'ios'" aria-labelledby="aj-version"><h2 id="aj-version" class="lau-seccion">Actualizaciones</h2>
          <div class="lau-hoja"><FilaAjuste :icono="cloudDownloadOutline" :titulo="plataforma === 'android' ? 'Descargar nueva versión' : 'LaU para Android'" nota="Carpeta de LaU con el APK más reciente" :href="VERSIONES" externo @click="abrirVersiones" /></div>
        </section>

        <section v-asoma aria-labelledby="aj-ayuda"><h2 id="aj-ayuda" class="lau-seccion">Ayuda y soporte</h2>
          <div class="lau-hoja"><FilaAjuste :icono="helpBuoyOutline" titulo="Escribirle a LaU" :nota="CORREO" :href="correoAyuda" /></div>
        </section>

        <button type="button" class="lau-boton lau-boton--borde ajustes__salir" @click="confirmarSalida"><ion-icon :icon="logOutOutline" aria-hidden="true" />Cerrar sesión</button>
        <p class="ajustes__version">LaU {{ version }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { IonContent, IonIcon, IonPage, alertController } from '@ionic/vue'
import { bookOutline, chevronForward, cloudDownloadOutline, colorPaletteOutline, colorWandOutline, createOutline, happyOutline, helpBuoyOutline, keyOutline, logOutOutline, mailUnreadOutline, notificationsOutline, schoolOutline, sparklesOutline } from 'ionicons/icons'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { NativeSettings, AndroidSettings, IOSSettings } from 'capacitor-native-settings'
import CabeceraPagina from '@/components/lau/CabeceraPagina.vue'
import FilaAjuste from '@/components/lau/FilaAjuste.vue'
import Retrato from '@/components/lau/Retrato.vue'
import { AuthService } from '@/services/auth'
import foro from '@/services/foroService'
import { pushNotificationsService } from '@/services/pushNotificationsService'
import { avisar } from '@/utils/useAvisos'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'
import { imagenesDe } from '@/utils/rincon'
import { ondaDeTema } from '@/utils/escenas'
import { TEMAS, useTema } from '@/utils/useTema'
import { useAmbientMode } from '@/utils/useAmbientMode'
import { refracta, useGlassMode } from '@/utils/useGlassMode'

const CORREO = 'lauapp.es@gmail.com'
const VERSIONES = 'https://drive.google.com/drive/folders/1pur2Gzg2vekayB0TLPNYZyA1zHzU2noN'
const sesion = useSesion()
const { esMovil } = useTamano()
const { tema, esOscuro, elegirTema } = useTema()
const sistema = window.matchMedia('(prefers-color-scheme: dark)')
/** La lluvia trae tus propios stickers, si decoraste tu rincón */
function cambiarTema(nuevo, e) {
  const cambia = (nuevo === 'sistema' ? sistema.matches : nuevo === 'oscuro') !== esOscuro.value
  if (!cambia) return elegirTema(nuevo)
  const mios = imagenesDe(ficha.value?.rincon?.objetos ?? [])
  ondaDeTema(e, () => elegirTema(nuevo), mios.length > 2 ? mios : undefined)
}
const temas = [{ id: 'sistema', texto: 'Sistema' }, { id: 'claro', texto: 'Claro' }, { id: 'oscuro', texto: 'Oscuro' }]
const { isAmbientMode, toggleAmbientMode } = useAmbientMode()
const { isGlassMode, toggleGlassMode } = useGlassMode()
const plataforma = Capacitor.getPlatform()
const version = ref(`${__LAU_VERSION__} · web`)
const correoAyuda = computed(() => `mailto:${CORREO}?subject=${encodeURIComponent('Ayuda con LaU')}&body=${encodeURIComponent(`\n\nVersión: ${version.value}`)}`)

/* ---- Qué se ve de tus estudios: se guarda en la cuenta, no en el dispositivo ---- */
const ficha = ref(null)
const guardando = ref('')
async function mostrar(campo, e) {
  const oculta = !e.target.checked
  guardando.value = campo
  try {
    ficha.value = await foro.editarPerfil({ [campo]: oculta })
  } catch (err) {
    avisar(err.message, { error: true })
  } finally {
    guardando.value = ''
    e.target.checked = !ficha.value[campo] // refleja lo que quedó guardado
  }
}

function flechas(e) {
  const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!paso) return
  e.preventDefault()
  const nuevo = TEMAS[(TEMAS.indexOf(tema.value) + paso + TEMAS.length) % TEMAS.length]
  cambiarTema(nuevo, document.querySelector(`[data-tema="${nuevo}"]`))
  nextTick(() => document.querySelector(`.temas [data-tema="${nuevo}"]`)?.focus())
}

/* ---- Avisos del teléfono: el interruptor refleja el permiso real ---- */
const pushDisponible = pushNotificationsService.isAvailable()
const push = ref(false)
const cambiandoPush = ref(false)
async function revisarPush() {
  if (!pushDisponible) return
  try {
    const { receive } = await PushNotifications.checkPermissions()
    push.value = receive === 'granted' && localStorage.getItem('lau_push_enabled') === 'true'
  } catch {
    push.value = false
  }
}
async function alternarPush(e) {
  const quiere = e.target.checked
  cambiandoPush.value = true
  try {
    if (quiere) {
      let { receive } = await PushNotifications.checkPermissions()
      if (receive.startsWith('prompt')) ({ receive } = await PushNotifications.requestPermissions())
      if (receive !== 'granted') {
        avisar('El permiso está apagado en tu teléfono.', { accion: { texto: 'Abrir ajustes', alTocar: () => { NativeSettings.open({ optionAndroid: AndroidSettings.AppNotification, optionIOS: IOSSettings.App }) } } })
        return
      }
      await pushNotificationsService.initialize(true)
    } else await pushNotificationsService.unregister()
    localStorage.setItem('lau_push_enabled', String(quiere))
  } catch {
    avisar('No pudimos cambiar los avisos. Probá de nuevo.', { error: true })
  } finally {
    await revisarPush()
    e.target.checked = push.value
    cambiandoPush.value = false
  }
}

// En el teléfono se abre dentro de la app; en la web, el enlace normal en otra pestaña
function abrirVersiones(e) {
  if (!Capacitor.isNativePlatform()) return
  e.preventDefault()
  Browser.open({ url: VERSIONES })
}
async function confirmarSalida() {
  const alerta = await alertController.create({
    header: '¿Cerrar sesión?', message: 'Tu borrador se queda guardado en este dispositivo, solo para tu cuenta.',
    buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Cerrar sesión', role: 'destructive', handler: () => { salir() } }],
  })
  await alerta.present()
}
async function salir() {
  try {
    await AuthService.logout()
  } finally {
    window.location.href = '/welcome' // recarga: no queda nada de la cuenta en memoria
  }
}

let escucha = null
onMounted(async () => {
  revisarPush()
  foro.perfil('me').then((d) => (ficha.value = d)).catch(() => {})
  if (!Capacitor.isNativePlatform()) return
  const info = await App.getInfo().catch(() => null)
  if (info) version.value = `${info.version} (${info.build})`
  escucha = await App.addListener('appStateChange', ({ isActive }) => isActive && revisarPush())
})
onBeforeUnmount(() => escucha?.remove())
</script>

<style scoped>
.ajustes { display: grid; gap: 26px; max-width: 640px; padding: 16px 16px 40px; }
.ajustes .lau-hoja { overflow: hidden; }
.ajustes .lau-seccion { margin: 0 4px 8px; }
.ajustes__cuenta { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-bottom: 1px solid var(--lau-linea); color: var(--lau-tinta); text-decoration: none; line-height: 1.35; }
.ajustes__cuenta span:nth-child(2) { flex: 1; min-width: 0; display: grid; overflow-wrap: anywhere; }
.ajustes__cuenta strong { font-size: 1.125rem; }
.ajustes__cuenta small { font-size: 0.9375rem; color: var(--lau-tinta-2); }
.ajustes__cuenta > ion-icon { flex: none; color: var(--lau-tinta-3); font-size: 1.125rem; }
.ajustes__cuenta:focus-visible { outline-offset: -3px; }
.temas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 16px 16px 14px; border-bottom: 1px solid var(--lau-linea); }
.temas button { display: grid; justify-items: center; gap: 10px; padding: 10px 10px 12px; border: 1.5px solid var(--lau-linea); border-radius: var(--lau-r-2); background: var(--lau-superficie); color: var(--lau-tinta); font-weight: 600; cursor: pointer; transition: border-color var(--lau-t-toque) ease, transform var(--lau-t-toque) var(--lau-curva); }
.temas button:active { transform: scale(0.97); }
.temas [aria-checked='true'] { border-color: var(--lau-accion); box-shadow: inset 0 0 0 1px var(--lau-accion); color: var(--lau-accion); }
.temas__muestra { display: grid; align-content: center; gap: 6px; width: 100%; height: 72px; padding: 0 14px; border-radius: var(--lau-r-1); --f: #f3f4f6; --l: #172033; --a: #8a2be2; background: var(--f); box-shadow: inset 0 0 0 1px rgba(23, 32, 51, 0.14); }
.temas__muestra i { height: 6px; border-radius: 3px; background: var(--l); }
.temas__muestra i:nth-child(1) { width: 70%; } .temas__muestra i:nth-child(2) { width: 100%; opacity: 0.35; } .temas__muestra i:nth-child(3) { width: 42%; background: var(--a); }
.temas__muestra.es-oscuro { --f: #12161f; --l: #eeece5; --a: #c79bff; }
.temas__muestra.es-sistema { background: linear-gradient(115deg, #f3f4f6 50%, #12161f 50%); } .temas__muestra.es-sistema i { background: #7b8598; opacity: 1; } .temas__muestra.es-sistema i:nth-child(3) { background: #a45cf0; }
.ajustes__salir { justify-self: start; }
.ajustes__version { margin: -10px 0 0; color: var(--lau-tinta-3); font-size: 0.9375rem; }
@media (min-width: 768px) { .ajustes { padding: 28px 24px 48px; } }
</style>
