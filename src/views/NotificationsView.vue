<template>
  <ion-page>
    <CabeceraPagina titulo="Avisos" :volver="esMovil" sin-linea>
      <template #acciones><button v-if="contadores.avisos" type="button" class="lau-boton lau-boton--texto" @click="leerTodo">Marcar todo leído</button><button type="button" class="lau-icono" aria-label="Más acciones de avisos" @click="masAcciones"><ion-icon :icon="ellipsisHorizontal" aria-hidden="true" /></button></template>
      <div v-marca:pastilla class="filtros" role="group" aria-label="Filtrar avisos"><button v-for="t in tipos" :key="t.id" type="button" class="lau-chip" :aria-pressed="tipo === t.id" @click="filtrar(t.id)">{{ t.texto }}</button></div>
    </CabeceraPagina>
    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="async (e) => { await cargar(); e.target.complete() }"><ion-refresher-content refreshing-spinner="crescent" /></ion-refresher>
      <div class="avisos">
        <div v-if="cargando && !avisos.length" class="avisos__pliego" aria-busy="true"><p class="solo-lector" role="status">Cargando avisos</p><EsqueletoHilo v-for="i in 3" :key="i" /></div>
        <EstadoVacio v-else-if="error && !avisos.length" titulo="No cargaron tus avisos" :texto="error" accion="Reintentar" @accion="cargar()" />
        <EstadoVacio v-else-if="!avisos.length" titulo="Nada nuevo por aquí" texto="Cuando respondan tu pregunta o les sirva algo tuyo, te avisamos." pieza="taza" />
        <ul v-else class="avisos__pliego"><NotificationItem v-for="n in avisos" :key="n.id" v-asoma="{ desde: 'translateX(56px) rotate(1.5deg)' }" :notification="n" @abrir="abrir" @borrar="borrar" /></ul>
        <button v-if="hayMas && avisos.length" type="button" class="lau-boton lau-boton--texto avisos__mas" :disabled="cargando" @click="cargar(pagina + 1)">{{ cargando ? 'Cargando…' : 'Ver anteriores' }}</button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent, actionSheetController, alertController, onIonViewWillEnter } from '@ionic/vue'
import { ellipsisHorizontal } from 'ionicons/icons'
import NotificationItem from '@/components/NotificationItem.vue'
import CabeceraPagina from '@/components/lau/CabeceraPagina.vue'
import EsqueletoHilo from '@/components/lau/EsqueletoHilo.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import { notificationsService } from '@/services/notificationsService'
import { comoError } from '@/services/foroService'
import { avisar } from '@/utils/useAvisos'
import { ponerAvisos, useContadores } from '@/utils/useContadores'
import { useTamano } from '@/utils/useTamano'
import { destinoDeAviso } from '@/utils/avisos'

const tipos = [{ id: 'all', texto: 'Todo' }, { id: 'respuestas', texto: 'Respuestas' }, { id: 'utilidad', texto: 'Me sirve' }, { id: 'mention', texto: 'Menciones' }, { id: 'follow', texto: 'Seguidores' }, { id: 'like', texto: 'Me gusta' }]
const router = useRouter()
const contadores = useContadores()
const { esMovil } = useTamano()
const avisos = ref([])
const tipo = ref('all')
const pagina = ref(1)
const hayMas = ref(false)
const cargando = ref(false)
const error = ref('')
let turno = 0

async function cargar(p = 1) {
  const mio = ++turno
  cargando.value = true
  error.value = ''
  try {
    const { data } = tipo.value === 'all' ? await notificationsService.getNotifications(p) : await notificationsService.getNotificationsByType(tipo.value, p)
    if (mio !== turno) return
    const vistos = new Set(p === 1 ? [] : avisos.value.map((n) => n.id))
    avisos.value = [...(p === 1 ? [] : avisos.value), ...(data.data ?? []).filter((n) => !vistos.has(n.id))]
    pagina.value = p
    hayMas.value = Boolean(data.next_page_url)
  } catch (e) {
    if (mio === turno) error.value = comoError(e, 'Probá de nuevo en un momento.').message
  } finally {
    if (mio === turno) cargando.value = false
  }
}
function filtrar(id) {
  tipo.value = id
  avisos.value = []
  cargar()
}
function abrir(n) {
  if (!n.read_at) {
    n.read_at = new Date().toISOString()
    ponerAvisos(contadores.avisos - 1)
    notificationsService.markAsRead(n.id).catch(() => (n.read_at = null))
  }
  const destino = destinoDeAviso(n)
  if (destino) router.push(destino)
}
async function leerTodo() {
  try {
    await notificationsService.markAllAsRead()
    avisos.value.forEach((n) => (n.read_at ??= new Date().toISOString()))
    ponerAvisos(0)
  } catch (e) {
    avisar(comoError(e, 'No pudimos marcarlos.').message, { error: true })
  }
}
async function borrar(n) {
  const antes = avisos.value
  avisos.value = antes.filter((x) => x.id !== n.id)
  try {
    await notificationsService.deleteNotification(n.id)
    if (!n.read_at) ponerAvisos(contadores.avisos - 1)
  } catch (e) {
    avisos.value = antes
    avisar(comoError(e, 'No pudimos borrar el aviso.').message, { error: true })
  }
}
async function limpiar() {
  const alerta = await alertController.create({ header: '¿Borrar los avisos leídos?', message: 'No se puede deshacer.', buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Borrar', role: 'destructive', handler: () => {
    notificationsService.clearReadNotifications().then(() => { avisos.value = avisos.value.filter((n) => !n.read_at); avisar('Avisos leídos borrados') }).catch((e) => avisar(comoError(e, 'No pudimos borrarlos.').message, { error: true }))
  } }] })
  await alerta.present()
}
async function masAcciones() {
  const hoja = await actionSheetController.create({ header: 'Avisos', buttons: [{ text: 'Borrar los leídos', role: 'destructive', handler: () => { limpiar() } }, { text: 'Ajustes de avisos', handler: () => { router.push('/tabs/ajustes') } }, { text: 'Cerrar', role: 'cancel' }] })
  await hoja.present()
}
onIonViewWillEnter(() => cargar())
</script>

<style scoped>
.filtros { display: flex; gap: 8px; padding: 2px 16px 12px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--lau-linea); }
.avisos { max-width: 768px; }
.avisos__pliego { margin: 0; padding: 0; background: var(--lau-superficie); border-bottom: 1px solid var(--lau-linea); list-style: none; }
.avisos__mas { display: flex; margin: 10px auto; }
@media (min-width: 768px) { .filtros { padding-inline: 24px; } .avisos { padding: 24px; } .avisos__pliego { border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); overflow: hidden; } }
</style>
