<template>
  <ion-page class="estudio tareas-pagina"><ion-content>
    <main class="es-marco tareas" :class="{ 'con-pildora': study.focusActive.value }">
      <header class="plan">
        <div class="plan__tope">
          <div class="plan__texto"><DynamicTaskHeading /><p role="status">{{ frase }}</p></div>
          <span class="plan__compa" aria-hidden="true"><RetratoFicha amplio :persona="yo" :gesto="gesto" /></span>
        </div>
        <SemanaTareas v-model="dia" :tareas="abiertas" />
      </header>
      <div class="tareas__cuerpo">
        <RenglonTarea class="tareas__renglon" :dia-elegido="dia" @creada="alCrear" @detallar="abrirFormulario" />
        <p v-if="error" class="es-aviso es-aviso--error" role="alert"><span>{{ error }}</span><button @click="load()">Reintentar</button></p>
        <p v-if="aviso" class="es-aviso" role="status"><span>{{ aviso }}</span><button class="es-cerrar" aria-label="Cerrar aviso" @click="aviso = ''">×</button></p>
        <p v-if="loading && !abiertas.length" class="tareas__espera" role="status">Buscando tus tareas…</p>
        <EstadoVacio v-else-if="!abiertas.length && !error" pieza="libreta" :titulo="stats?.completed ? '¡Todo al día!' : 'Tu lista está en blanco'" :texto="stats?.completed ? 'No te queda nada pendiente. Disfrutalo.' : 'Escribí arriba lo primero que tengás que entregar.'" />
        <EstadoVacio v-else-if="dia && !grupos.length" pieza="taza" :titulo="`Nada para ${dia === diaDe() ? 'hoy' : nombreDia(dia)}`" texto="Lo que anotés arriba queda para ese día." />
        <section v-for="g in grupos" :key="g.id" class="grupo" :class="`grupo--${g.id}`" :aria-labelledby="`grupo-${g.id}`">
          <h2 :id="`grupo-${g.id}`">{{ g.titulo }}<span aria-hidden="true"><NumeroVivo :valor="g.tareas.length" /></span></h2>
          <TransitionGroup tag="div" name="es-lista" class="grupo__lista"><TaskCard v-for="t in g.tareas" :key="clave(t)" :task="t" @study="estudiar" @alternar="alternar" /></TransitionGroup>
        </section>
        <button v-if="page < lastPage" type="button" class="es-chip tareas__mas" :disabled="loading" @click="load(true)">{{ loading ? 'Cargando…' : 'Ver más tareas' }}</button>

        <section v-if="cuantasListas || cerradas.length" class="grupo grupo--listas">
          <h2><button type="button" :aria-expanded="verListas" @click="abrirListas">Listas<span aria-hidden="true"><NumeroVivo :valor="cuantasListas" /></span><ion-icon :icon="chevronDown" aria-hidden="true" /></button></h2>
          <template v-if="verListas">
            <TransitionGroup tag="div" name="es-lista" class="grupo__lista"><TaskCard v-for="t in cerradas" :key="clave(t)" :task="t" @alternar="alternar" /></TransitionGroup>
            <button v-if="paginaListas < ultimaListas" type="button" class="es-chip tareas__mas" @click="cargarListas(true)">Ver más</button>
          </template>
        </section>
      </div>
      <Transition name="deshacer"><div v-if="ultima" class="deshacer" role="status"><span class="es-corta">{{ ultima.a === 'completed' ? '¡Una menos!' : 'De vuelta en tu lista' }}</span><button type="button" @click="deshacer">Deshacer</button></div></Transition>
    </main>
  </ion-content></ion-page>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, modalController } from '@ionic/vue'
import { chevronDown } from 'ionicons/icons'
import CreateTaskModal from '@/components/CreateTaskModal.vue'
import TaskCard from '@/components/TaskCard.vue'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import NumeroVivo from '@/components/lau/NumeroVivo.vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import DynamicTaskHeading from '@/components/tasks/DynamicTaskHeading.vue'
import RenglonTarea from '@/components/tasks/RenglonTarea.vue'
import SemanaTareas from '@/components/tasks/SemanaTareas.vue'
import tasksService from '@/services/tasksService'
import { agrupar, diaDe, nombreDia, vencida, type Tarea } from '@/utils/estudio/tareas'
import { useSesion } from '@/utils/useSesion'
import { study } from '@/utils/useStudy'
import { useStudyScreen } from '@/utils/useStudyScreen'
import '@/components/study/estudio.css'

const router = useRouter(), sesion = useSesion(), yo = computed(() => (sesion.user ?? undefined) as Record<string, any> | undefined)
const abiertas = ref<Tarea[]>([]), cerradas = ref<Tarea[]>([]), stats = ref<Record<string, number> | null>(null)
const loading = ref(true), error = ref(''), aviso = ref(''), page = ref(1), lastPage = ref(1), dia = ref<string | null>(null)
const verListas = ref(false), paginaListas = ref(0), ultimaListas = ref(1), feliz = ref(false)
const clave = (t: Tarea) => t.id ?? t.uuid_cliente ?? t.title
const grupos = computed(() => agrupar(dia.value ? abiertas.value.filter((t) => t.due_date && diaDe(t.due_date) === dia.value) : abiertas.value))
const cuantasListas = computed(() => (stats.value ? stats.value.completed + stats.value.cancelled : 0))
const frase = computed(() => {
  if (!stats.value) return ''
  const n = stats.value.pending + stats.value.in_progress, b = stats.value.pomodoros_today, tarde = stats.value.overdue
  return `${n ? `${n} por hacer${tarde ? `, ${tarde} ${tarde === 1 ? 'vencida' : 'vencidas'}` : ''}` : 'Nada pendiente'}${b ? `. Hoy llevás ${b} ${b === 1 ? 'bloque' : 'bloques'}` : ''}.`
})
const gesto = computed(() => (feliz.value ? { ojos: 'felices', cejas: 'altas', boca: 'risa' } : abiertas.value.filter((t) => vencida(t)).length > 2 ? { cejas: 'altas', boca: 'sorpresa' } : undefined))

const pedir = (status: string, n: number) => tasksService.getTasks({ status, sortBy: 'agenda', page: n } as never)
let request = 0
async function load(append = false) {
  const id = ++request
  loading.value = true
  error.value = ''
  try {
    const [list, summary] = await Promise.all([pedir('open', append ? page.value + 1 : 1), tasksService.getTasksStats()])
    if (id !== request) return
    abiertas.value = append ? [...abiertas.value, ...list.data.data] : list.data.data
    stats.value = summary.data
    page.value = list.data.current_page
    lastPage.value = list.data.last_page
    if (verListas.value && !append) await cargarListas()
  } catch { if (id === request) error.value = 'No pudimos cargar tus tareas. Probá de nuevo.' } finally { if (id === request) loading.value = false }
}
async function cargarListas(mas = false) {
  try {
    const r = await pedir('closed', mas ? paginaListas.value + 1 : 1)
    cerradas.value = mas ? [...cerradas.value, ...r.data.data] : r.data.data
    paginaListas.value = r.data.current_page
    ultimaListas.value = r.data.last_page
  } catch { error.value = 'No pudimos cargar las que ya terminaste.' }
}
function abrirListas() { verListas.value = !verListas.value; if (verListas.value) void cargarListas() }

/* ---- Completar, volver a abrir y deshacer ---- */
type Cambio = { tarea: Tarea; de: string; a: string }
const ultima = ref<Cambio | null>(null)
let fin: ReturnType<typeof setTimeout> | undefined, finFeliz: ReturnType<typeof setTimeout> | undefined
async function cambiar({ tarea, de, a }: Cambio) {
  request++ // una carga que venía en camino traería el estado anterior
  loading.value = false
  const lista = a === 'completed'
  if (lista) { abiertas.value = abiertas.value.filter((t) => t.id !== tarea.id); cerradas.value = [{ ...tarea, status: a }, ...cerradas.value] }
  else { cerradas.value = cerradas.value.filter((t) => t.id !== tarea.id); abiertas.value = [...abiertas.value, { ...tarea, status: a }] }
  if (stats.value) stats.value = { ...stats.value, [de]: Math.max(0, stats.value[de] - 1), [a]: stats.value[a] + 1, overdue: Math.max(0, stats.value.overdue - (lista && vencida(tarea) ? 1 : 0)) }
  try { await tasksService.updateTask(tarea.id, { status: a }); study.revision.value++ }
  catch (e) {
    if ((e as { response?: unknown }).response) { error.value = 'No pudimos guardar ese cambio. Probá de nuevo.'; ultima.value = null; await load() }
    else aviso.value = 'Lo guardamos en este dispositivo. Se sincroniza cuando vuelva la conexión.'
  }
}
function alternar(t: Tarea) {
  const tarea = [...abiertas.value, ...cerradas.value].find((x) => x.id === t.id)
  if (!tarea) return
  const abierta = tarea.status === 'pending' || tarea.status === 'in_progress'
  ultima.value = { tarea, de: tarea.status, a: abierta ? 'completed' : tarea.completed_pomodoros ? 'in_progress' : 'pending' }
  feliz.value = abierta
  clearTimeout(fin)
  clearTimeout(finFeliz)
  fin = setTimeout(() => (ultima.value = null), 6000)
  finFeliz = setTimeout(() => (feliz.value = false), 2600)
  void cambiar(ultima.value)
}
function deshacer() {
  const u = ultima.value
  ultima.value = null
  if (u) void cambiar({ tarea: { ...u.tarea, status: u.a }, de: u.a, a: u.de })
}

const estudiar = (t: Tarea) => router.push({ path: '/tabs/study', query: { task: String(t.id), tab: 'focus' } })
function alCrear(tarea: Tarea, sinConexion: boolean) {
  abiertas.value = [{ ...tarea, status: tarea.status ?? 'pending' }, ...abiertas.value]
  if (stats.value) stats.value = { ...stats.value, pending: stats.value.pending + 1 }
  if (sinConexion) aviso.value = 'La guardamos en este dispositivo. Se sincroniza cuando vuelva la conexión.'
}
async function abrirFormulario(inicial: Partial<Tarea>) {
  const modal = await modalController.create({ component: CreateTaskModal, cssClass: 'ficha-modal', componentProps: { inicial } })
  await modal.present()
  const { data } = await modal.onDidDismiss()
  if (!data?.created) return
  await load()
  if (data.offline && data.task) alCrear(data.task, true)
}
useStudyScreen(() => load(), ['tasks', 'stats', 'timer'])
onBeforeUnmount(() => { request++; clearTimeout(fin); clearTimeout(finFeliz) })
</script>
<style scoped>
.tareas { position: relative; max-width: 760px; }
.plan { position: relative; overflow-x: clip; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; margin: calc(-16px - var(--ion-safe-area-top, 0px)) -16px 0; padding: calc(26px + var(--ion-safe-area-top, 0px)) 16px 56px; border-radius: 0 0 34px 34px; background: #ffd23f; color: #172033; }
.ion-palette-dark .plan { background: #e0a91c; }
.con-pildora .plan { padding-top: calc(92px + var(--ion-safe-area-top, 0px)); }
.plan__tope { display: grid; grid-template-columns: minmax(0, 1fr) 118px; align-items: end; gap: 6px; }
.plan__texto { padding-bottom: 14px; }
.plan__texto p { min-height: 1.5em; margin-top: 6px; font-size: 1.0625rem; font-weight: 500; }
.plan__compa { display: block; margin-bottom: -28px; }
.plan .dias { position: relative; z-index: 1; }
.tareas__cuerpo { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; margin-top: -36px; }
.tareas__renglon { position: relative; z-index: 2; }
.tareas__espera { padding: 40px; text-align: center; color: var(--lau-tinta-2); }
.tareas .es-aviso { margin: 0 !important; }
.grupo { min-width: 0; }
.grupo h2 { display: flex; align-items: center; gap: 8px; margin: 4px 4px 10px; font-family: var(--lau-titular); font-size: 1.25rem; font-weight: 700; }
.grupo h2 > span, .grupo h2 button > span { display: inline-grid; place-items: center; min-width: 28px; height: 28px; padding: 0 8px; border-radius: 28px; background: var(--lau-superficie-2); font-size: 1rem; }
.grupo--vencidas h2 > span { background: var(--lau-peligro-suave); color: var(--lau-peligro); }
.grupo h2 button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 0; border: 0; background: none; font: inherit; text-align: left; }
.grupo h2 ion-icon { margin-left: auto; transition: transform 300ms var(--lau-asiento); }
.grupo h2 [aria-expanded='true'] ion-icon { transform: rotate(180deg); }
.grupo__lista { position: relative; display: grid; gap: 8px; }
.tareas__mas { width: 100%; }
.tareas__mas:not(:first-child) { margin-top: 8px; }
.deshacer { position: fixed; z-index: 950; left: 16px; right: 16px; bottom: calc(var(--lau-nav-space, 76px) + 14px); display: flex; align-items: center; justify-content: space-between; gap: 12px; width: max-content; max-width: calc(100% - 32px); margin: 0 auto; padding: 4px 6px 4px 22px; border-radius: 999px; background: var(--lau-tinta); color: var(--lau-papel); font-weight: 650; box-shadow: var(--lau-sombra-3); }
.deshacer button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: none; color: inherit; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
.deshacer-enter-active { transition: transform 460ms var(--lau-asiento), opacity 160ms ease; }
.deshacer-leave-active { transition: transform 200ms ease, opacity 200ms ease; }
.deshacer-enter-from, .deshacer-leave-to { transform: translateY(30px) scale(0.92); opacity: 0; }
@media (max-width: 359px) { .plan__tope { grid-template-columns: minmax(0, 1fr) 84px; gap: 18px; } }
@media (min-width: 768px) { .plan { margin: 0; padding: 32px 32px 64px; border-radius: 38px; } .con-pildora .plan { padding-top: 32px; } .plan__tope { grid-template-columns: minmax(0, 1fr) 176px; } .plan__compa { margin: -56px 0 -28px; } .tareas__cuerpo { padding: 0 32px; } .dias { gap: 8px !important; } .deshacer { bottom: 28px; } }
@media (min-width: 1100px) {
  /* El plan queda a la izquierda, a la vista mientras la lista corre */
  .tareas { display: grid; grid-template-columns: 380px minmax(0, 1fr); gap: 28px; align-items: start; max-width: 1080px; }
  .plan { position: sticky; top: 28px; padding: 30px 24px 26px; }
  .plan__tope { grid-template-columns: minmax(0, 1fr); }
  .plan__compa { order: -1; width: 212px; margin: -6px auto 10px; }
  .plan__texto { padding: 0; }
  .tareas__cuerpo { margin-top: 0; padding: 0; }
}
</style>
