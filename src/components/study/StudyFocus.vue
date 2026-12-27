<template>
  <section class="foco es-cielo" :class="[`foco--${momento}`, { 'es-vivo': vivo }]" :data-cielo="cielo">
    <div class="foco__escena">
      <CieloEstudio :clase="cielo" />
      <header class="foco__tope">
        <div class="crece">
          <p class="foco__contexto">{{ contexto }}</p>
          <h1 class="es-corta">{{ titulo }}</h1>
        </div>
        <button v-if="!vivo" type="button" class="foco__ritmo" aria-label="Ajustar tu ritmo" @click="$emit('settings')"><ion-icon :icon="optionsOutline" aria-hidden="true" /></button>
      </header>

      <div v-if="timer.status !== 'recovery'" ref="reloj" class="foco__reloj">
        <AcompananteEstudio class="foco__compa" :persona="persona" :animo="animo" :audifonos="Boolean(audible)" />
        <DialReloj :minutos="minutos" :editable="reposo" :avance="remaining / timer.duration" @mover="previa = $event" @elegir="elegirMinutos">
          <div role="timer" :aria-label="`${phaseLabel}: ${clock}`"><StudyClock :value="clock" /></div>
          <span class="foco__pie">{{ pie }}</span>
        </DialReloj>
        <button v-for="s in objetos" :key="s.id" type="button" class="foco__objeto" :class="`es-${s.lado}`" tabindex="-1" aria-hidden="true" @click="tocarObjeto"><svg :viewBox="CAJA_STICKER" v-html="pintarSticker(s.id)" /></button>
      </div>
      <div v-else class="foco__reloj"><AcompananteEstudio class="foco__compa" :persona="persona" animo="espera" /></div>

      <div class="foco__mesa">
        <div v-if="timer.status === 'recovery'" class="recuperar">
          <h2>Tenés una sesión en curso</h2>
          <p class="es-suave">Seguí a tu ritmo. Contamos desde que volvés.</p>
          <button class="foco__principal es-principal" :disabled="busy" @click="study.recover()">Continuar sesión</button>
          <button class="es-enlace" :disabled="busy" @click="study.finish()">Finalizar sesión</button>
        </div>
        <template v-else>
          <div v-if="reposo" class="foco__rapidos" role="group" aria-label="Duraciones rápidas">
            <button v-for="m in [15, 25, 50]" :key="m" type="button" class="es-chip" :aria-pressed="minutos === m" @click="elegirMinutos(m)">{{ m }} min</button>
          </div>

          <FraseEstudio v-if="vivo" :semilla="timer.session?.uuid_cliente" />
          <div class="foco__ciclos" role="img" :aria-label="`${hechos} de ${preferences.cycles_before_long_break} bloques antes del descanso largo`">
            <TomateCiclo v-for="n in preferences.cycles_before_long_break" :key="n" :lleno="n <= hechos" :avance="n === hechos + 1 && vivo ? 1 - remaining / timer.duration : null" :class="{ 'recien': n === hechos && recien }" />
            <svg class="foco__premio" :class="{ 'es-lleno': timer.phase === 'long_break' }" :viewBox="CAJA_STICKER" v-html="pintarSticker('taza')" />
          </div>

          <div class="foco__controles">
            <button v-if="timer.status === 'idle'" class="foco__principal es-principal" :disabled="busy || !ready || !!timer.pending" @click="comenzar"><ion-icon :icon="play" aria-hidden="true" />{{ timer.startUuid ? 'Continuar sesión' : 'Comenzar enfoque' }}</button>
            <button v-else-if="timer.status === 'running' && timer.phase !== 'focus'" class="foco__principal es-principal" :disabled="busy" @click="saltarDescanso"><ion-icon :icon="play" aria-hidden="true" />Seguir estudiando</button>
            <button v-else-if="timer.status === 'running'" class="foco__principal es-principal es-neutro" :disabled="busy" @click="study.pause()"><ion-icon :icon="pause" aria-hidden="true" />Pausar</button>
            <button v-else-if="timer.status === 'paused'" class="foco__principal es-principal" :disabled="busy" @click="study.resume()"><ion-icon :icon="play" aria-hidden="true" />Continuar</button>
            <div v-if="timer.status !== 'idle'" class="foco__otras">
              <template v-if="timer.phase === 'focus'">
                <button class="es-enlace" :disabled="busy" @click="restart"><ion-icon :icon="refresh" aria-hidden="true" />Reiniciar</button>
                <button class="es-enlace" :disabled="busy" @click="finish"><ion-icon :icon="flag" aria-hidden="true" />Terminar antes</button>
              </template>
              <template v-else>
                <button v-if="timer.status === 'running'" class="es-enlace" :disabled="busy" @click="study.pause()"><ion-icon :icon="pause" aria-hidden="true" />Pausar</button>
                <button class="es-enlace" :disabled="busy" @click="study.finish()"><ion-icon :icon="flag" aria-hidden="true" />Terminar por hoy</button>
              </template>
            </div>
          </div>

          <Transition name="es-cambio"><ResumenBloque v-if="summary && !vivo" :key="summary.uuid" :datos="summary" :tarea="tareaResumen" /></Transition>
          <AccesoMesas v-if="!vivo" />
          <FraseEstudio v-if="!vivo && !summary" class="foco__frase" :semilla="String(timer.completed)" />
          <SonidoAmbiente v-if="vivo" class="foco__sonido" />
          <p v-if="vivo && gente" class="foco__gente"><i aria-hidden="true" />{{ gente }}</p>
        </template>
      </div>
    </div>

    <aside v-if="!vivo && timer.status !== 'recovery'" class="foco__lado">
      <template v-if="reposo">
        <section v-if="ancho" v-asoma class="es-caja"><h2>¿En qué te enfocás?</h2><ElegirTarea :tope="4" /></section>
        <button v-else type="button" class="es-caja foco__tarea" @click="eligiendo = true">
          <svg :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarSticker(timer.taskId ? 'libreta' : 'foco')" />
          <span class="crece"><small>{{ timer.taskId ? 'Te enfocás en' : '¿En qué te enfocás?' }}</small><b class="es-corta">{{ timer.taskId ? timer.activity : 'Elegí una tarea' }}</b></span>
          <ion-icon :icon="chevronForward" aria-hidden="true" />
        </button>
      </template>
      <div v-asoma class="es-caja"><MetaDiaria /></div>
      <section v-asoma class="es-caja"><h2 class="foco__rotulo">Para acompañarte</h2><SonidoAmbiente /></section>
      <p v-if="gente" class="foco__gente" :class="{ 'es-nadie': !hoy.gente }"><i aria-hidden="true" />{{ gente }}</p>
    </aside>
    <HojaEstudio v-if="eligiendo" ref="hoja" titulo="¿En qué te enfocás?" @cerrar="eligiendo = false"><ElegirTarea @lista="hoja?.cerrar()" /></HojaEstudio>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon, alertController } from '@ionic/vue'
import { chevronForward, flag, optionsOutline, pause, play, refresh } from 'ionicons/icons'
import tasksService from '@/services/tasksService'
import { audible } from '@/utils/estudio/ambiente'
import { cieloDeHora, horaLocal } from '@/utils/estudio/cielo'
import { cargarGente, cargarHoy, hoy } from '@/utils/estudio/hoy'
import { pulso, useAncho } from '@/utils/estudio/pantalla'
import type { Tarea } from '@/utils/estudio/tareas'
import { inundar } from '@/utils/escenas'
import { animar, asoma as vAsoma } from '@/utils/movimiento'
import { estallar, lluvia } from '@/utils/estudio/fiesta'
import { CAJA_STICKER, pintarSticker } from '@/utils/stickers'
import { useSesion } from '@/utils/useSesion'
import { study } from '@/utils/useStudy'
import AccesoMesas from './mesa/AccesoMesas.vue'
import AcompananteEstudio, { type Animo } from './AcompananteEstudio.vue'
import CieloEstudio from './CieloEstudio.vue'
import DialReloj from './DialReloj.vue'
import ElegirTarea from './ElegirTarea.vue'
import FraseEstudio from './FraseEstudio.vue'
import HojaEstudio from './HojaEstudio.vue'
import MetaDiaria from './MetaDiaria.vue'
import ResumenBloque from './ResumenBloque.vue'
import SonidoAmbiente from './SonidoAmbiente.vue'
import StudyClock from './StudyClock.vue'
import TomateCiclo from './TomateCiclo.vue'

defineEmits(['settings'])
const { timer, remaining, ready, busy, preferences, summary } = study
const sesion = useSesion(), persona = computed(() => (sesion.user ?? undefined) as Record<string, any> | undefined)
const ancho = useAncho(1000), eligiendo = ref(false), hoja = ref<InstanceType<typeof HojaEstudio> | null>(null), reloj = ref<HTMLElement | null>(null)

/* ---- En qué momento estamos ---- */
const reposo = computed(() => timer.status === 'idle' && timer.phase === 'focus' && !timer.startUuid)
/** Enfoque en marcha o en pausa: la pantalla se apaga y queda solo lo necesario */
const vivo = computed(() => timer.phase === 'focus' && (timer.status === 'running' || timer.status === 'paused'))
const momento = computed(() => (timer.status === 'recovery' ? 'recuperar' : timer.phase === 'short_break' ? 'corto' : timer.phase === 'long_break' ? 'largo' : vivo.value ? 'vivo' : 'reposo'))
const hora = ref(horaLocal())
const cielo = computed(() => (vivo.value ? 'foco' : timer.phase === 'short_break' ? 'corto' : timer.phase === 'long_break' ? 'largo' : cieloDeHora(hora.value)))
const phaseLabel = computed(() => (timer.phase === 'focus' ? 'Enfoque' : timer.phase === 'short_break' ? 'Descanso corto' : 'Descanso largo'))
const contexto = computed(() => (timer.status === 'paused' ? 'En pausa' : timer.status === 'recovery' ? 'Te estábamos esperando' : timer.phase !== 'focus' ? phaseLabel.value : vivo.value ? (task.value?.estimated_pomodoros ? `Bloque ${(task.value.completed_pomodoros ?? 0) + 1} de ${Math.max(task.value.estimated_pomodoros, (task.value.completed_pomodoros ?? 0) + 1)}` : 'En enfoque') : { manana: 'Buenos días', dia: 'Buenas tardes', tarde: 'Buenas tardes', noche: 'Buenas noches' }[cielo.value as 'dia']))
const titulo = computed(() => (timer.phase !== 'focus' ? (timer.phase === 'long_break' ? 'Te ganaste un buen rato' : 'Soltá el lápiz un momento') : timer.taskId ? timer.activity : 'Estudio libre'))
const pie = computed(() => (reposo.value ? 'Girá el aro' : timer.status === 'paused' ? 'En pausa' : ''))

/* ---- El tiempo ---- */
const previa = ref<number | null>(null)
const minutos = computed(() => previa.value ?? preferences.focus_minutes)
const clock = computed(() => {
  const s = reposo.value ? minutos.value * 60 : remaining.value
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
})
let guardar: ReturnType<typeof setTimeout> | undefined, porGuardar: number | null = null
function elegirMinutos(m: number) {
  previa.value = m
  porGuardar = m
  clearTimeout(guardar)
  guardar = setTimeout(fijarMinutos, 450)
}
async function fijarMinutos() {
  clearTimeout(guardar)
  const m = porGuardar
  porGuardar = null
  if (m !== null && m !== preferences.focus_minutes) await study.setFocusMinutes(m)
  if (porGuardar === null) previa.value = null
}
// La oscuridad del enfoque sale del botón y cubre la pantalla; el reloj arranca cuando ya la tapó
function comenzar(e: Event) {
  void fijarMinutos()
  pulso(true)
  inundar(e, '#1c1b18', () => { void study.start() })
}
/** El descanso se corta y arranca el siguiente bloque, con la misma inundación */
function saltarDescanso(e: Event) {
  inundar(e, '#1c1b18', () => { void study.finish(); void study.start() })
}

/* ---- Bloques y compañía ---- */
// Tras el descanso largo la fila empieza de nuevo; durante ese descanso se ve completa
const hechos = computed(() => { const n = preferences.cycles_before_long_break, r = timer.completed % n; return r === 0 && timer.completed > 0 && timer.phase === 'long_break' ? n : r })
const recien = ref(false), festejando = ref(false)
let finFestejo: ReturnType<typeof setTimeout> | undefined
watch(() => timer.completed, (n, antes) => {
  if (n <= antes) return
  festejando.value = recien.value = true
  lluvia({ stickers: ['birrete', 'estrella', 'foco', 'cohete', 'rayo', 'libreta'], cantidad: 30 })
  clearTimeout(finFestejo)
  finFestejo = setTimeout(() => { festejando.value = recien.value = false }, 6000)
})
const animo = computed<Animo>(() => (festejando.value ? 'festeja' : timer.status === 'paused' ? 'espera' : vivo.value ? 'concentrado' : timer.phase !== 'focus' ? 'duerme' : minutos.value >= 90 ? 'sorpresa' : 'listo'))
const objetos = computed(() => (vivo.value ? [] : timer.phase === 'long_break' ? [{ id: 'taza', lado: 'izq' }, { id: 'torogoz', lado: 'der' }] : timer.phase === 'short_break' ? [{ id: 'taza', lado: 'izq' }, { id: 'nota', lado: 'der' }] : [{ id: 'taza', lado: 'izq' }, { id: 'libreta', lado: 'der' }]))
function tocarObjeto(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  animar(el, [{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-16deg)' }, { transform: 'translateY(3px) rotate(6deg)' }, { transform: 'none' }], { duration: 640 })
  estallar(el, { stickers: ['nota', 'rayo', 'estrella'], cantidad: 8, fuerza: 0.7 })
}
const gente = computed(() => (hoy.gente === null ? '' : hoy.gente === 0 ? (vivo.value ? '' : 'Nadie más está en enfoque ahora: abrí vos la jornada.') : hoy.gente === 1 ? '1 persona más está en enfoque ahora' : `${hoy.gente} personas más están en enfoque ahora`))

/* ---- La tarea ---- */
const task = ref<Tarea | null>(null)
const tareaResumen = computed(() => (summary.value?.activity ? (summary.value.task as Tarea | null)?.status === 'completed' || !task.value ? (summary.value.task as Tarea | null) ?? task.value : task.value : null))
let request = 0
async function loadTask() {
  const id = ++request, taskId = timer.taskId
  if (!taskId) { task.value = null; return }
  try {
    const result = await tasksService.getTaskById(taskId)
    if (id === request && taskId === timer.taskId) task.value = result.data
  } catch { /* sin conexión el reloj sigue */ }
}
const actualizar = () => { void loadTask(); cargarHoy().catch(() => {}) }
let ronda: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  actualizar()
  void cargarGente()
  ronda = setInterval(() => { if (document.visibilityState !== 'visible' || !reloj.value?.offsetParent) return; hora.value = horaLocal(); void cargarGente() }, 60000)
})
watch([() => timer.taskId, study.revision], actualizar)
watch(() => timer.status, () => void cargarGente())
onBeforeUnmount(() => { request++; clearInterval(ronda); clearTimeout(finFestejo); if (porGuardar !== null) void fijarMinutos() })

async function confirmar(header: string, message: string, si: string, hacer: () => void) {
  const alert = await alertController.create({ header, message, buttons: [{ text: 'Seguir', role: 'cancel' }, { text: si, handler: hacer }] })
  await alert.present()
}
const finish = () => confirmar('¿Terminar el enfoque?', 'Tu tiempo estudiado queda guardado.', 'Terminar', () => { void study.finish() })
const restart = () => confirmar('¿Reiniciar esta sesión?', 'El enfoque se cancela sin sumar tiempo y el reloj queda listo para empezar de nuevo.', 'Reiniciar', () => { void study.finish(true) })
</script>

<style scoped>
.foco { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.foco__escena { position: relative; display: flex; flex-direction: column; min-width: 0; margin: calc(-16px - var(--ion-safe-area-top, 0px)) -16px 0; padding-top: calc(14px + var(--ion-safe-area-top, 0px)); }
.foco__escena > .cielo { inset: 0 0 auto; height: calc(100% - 190px); min-height: 380px; }
.foco__tope { position: relative; z-index: 3; display: flex; align-items: flex-start; gap: 12px; padding: 0 16px 0 20px; color: var(--cielo-tinta); transition: color 500ms ease; }
.foco__tope .crece { flex: 1; min-width: 0; }
.foco__contexto { font-size: 1rem; font-weight: 600; }
.foco__tope h1 { font-family: var(--lau-titular); font-size: 1.5rem; font-weight: 700; line-height: 1.25; }
.foco__ritmo { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border: 0; border-radius: 50%; background: var(--lau-superficie); color: var(--lau-tinta); font-size: 1.5rem; box-shadow: var(--lau-sombra-2); transition: transform 160ms var(--lau-curva), rotate 400ms var(--lau-asiento); }
.foco__ritmo:active { transform: scale(0.9); rotate: 40deg; }

.foco__reloj { position: relative; z-index: 2; width: min(286px, 78vw); margin: 150px auto 0; --cifra: 72px; }
.foco__compa { position: absolute; left: 50%; top: -56%; width: 60%; translate: -50% 0; }
.foco__pie { min-height: 1.4em; margin-top: -2px; font-size: 1rem; font-weight: 600; color: var(--lau-tinta-2); }
.foco__objeto { position: absolute; bottom: 2px; width: 74px; padding: 0; border: 0; background: none; }
.foco__objeto svg { display: block; width: 100%; overflow: visible; filter: drop-shadow(0 5px 5px rgba(20, 12, 40, 0.24)); }
.foco__objeto.es-izq { left: -36px; rotate: -8deg; }
.foco__objeto.es-der { right: -36px; rotate: 9deg; }

/* La mesa: una hoja levantada sobre la que se apoya el reloj */
.foco__mesa { position: relative; z-index: 1; display: grid; justify-items: center; gap: 14px; margin-top: -96px; padding: 112px 16px 4px; border-radius: 34px 34px 0 0; background: var(--lau-papel); transition: background-color 500ms ease; }
.foco__mesa > * { width: 100%; max-width: 420px; }
.foco__rapidos { display: flex; justify-content: center; gap: 8px; }
.foco__ciclos { display: flex; align-items: center; justify-content: center; gap: 6px; }
.foco__ciclos .tomate { width: min(32px, 7.4%); }
.foco__ciclos .recien { animation: recien 900ms var(--lau-asiento); }
@keyframes recien { 0% { transform: scale(0.2) rotate(-60deg); } 55% { transform: scale(1.5) rotate(8deg); } 100% { transform: none; } }
.foco__premio { width: 36px; margin-left: 6px; overflow: visible; opacity: 0.35; filter: grayscale(1); transition: opacity 400ms ease, filter 400ms ease; }
.foco__premio.es-lleno { opacity: 1; filter: none; }
.foco__controles { display: grid; justify-items: center; gap: 4px; }
.foco__otras { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 8px; margin-top: 8px; }
.foco__sonido { margin-top: 6px; }
.foco__frase { margin-top: 10px; }
.foco__gente { display: flex; align-items: center; justify-content: center; gap: 10px; text-align: center; color: var(--lau-tinta-2); }
.foco__gente i { width: 10px; height: 10px; flex: none; border-radius: 50%; background: #12b76a; }
.foco__gente.es-nadie i { background: var(--es-hueco); }
.recuperar { display: grid; justify-items: center; gap: 8px; text-align: center; }
.recuperar h2 { font-family: var(--lau-titular); font-size: 1.375rem; }
.recuperar .foco__principal { margin-top: 10px; }
/* Se asoma por detrás de la hoja: nunca tapa lo que hay que leer */
.foco--recuperar .foco__mesa { margin-top: -30px; padding-top: 34px; }
.foco--recuperar .foco__compa { position: relative; left: auto; top: auto; margin: 0 auto; translate: none; }
.foco.foco--recuperar .foco__reloj { z-index: 0; margin-top: 20px; }

.foco__lado { display: grid; gap: 14px; align-content: start; min-width: 0; }
.foco__lado h2 { margin-bottom: 12px; }
.foco__lado :deep(.meta h2) { margin: 0; }
.foco__tarea { display: flex; align-items: center; gap: 14px; width: 100%; border: 0; text-align: left; transition: transform 160ms var(--lau-curva); }
.foco__tarea:active { transform: scale(0.98); }
.foco__tarea svg { width: 48px; flex: none; overflow: visible; }
.foco__tarea .crece { display: grid; flex: 1; min-width: 0; line-height: 1.3; }
.foco__tarea small { font-size: 0.9375rem; color: var(--lau-tinta-2); }
.foco__tarea b { font-family: var(--lau-titular); font-size: 1.125rem; }
.foco__tarea ion-icon { font-size: 1.375rem; color: var(--lau-tinta-2); }

.es-vivo .foco__mesa { background: transparent; }
.es-vivo .foco__reloj { --cifra: 78px; }
/* En el descanso el reloj cede lugar a lo que lograste */
@media (max-width: 767px) { :is(.foco--corto, .foco--largo) .foco__reloj { width: 232px; margin-top: 118px; --cifra: 60px; } :is(.foco--corto, .foco--largo) .foco__objeto { width: 84px; } }
@media (max-width: 359px) { .foco__reloj { --cifra: 62px; margin-top: 118px; } }
/* Teléfonos bajos: el botón entra sin deslizar */
@media (max-height: 720px) and (max-width: 767px) { .foco .foco__reloj { width: 208px; margin-top: 104px; --cifra: 53px; } .foco__contexto { position: absolute; clip-path: inset(50%); } .foco__objeto { width: 62px; } .foco__pie { font-size: 0.9375rem; } .foco__mesa { gap: 10px; margin-top: -80px; padding-top: 92px; } .foco__ciclos .tomate { width: 24px; } .foco__premio { width: 28px; } .foco__principal { min-height: 54px; } }
@media (max-height: 600px) and (max-width: 767px) { .foco .foco__reloj { margin-top: 98px; } .foco--reposo .foco__ciclos { display: none; } }
@media (min-width: 768px) and (max-width: 999px) { .foco__escena { margin: 0; border-radius: 34px; overflow: hidden; } .foco__reloj { width: 330px; --cifra: 84px; margin-top: 160px; } .foco__mesa { padding-bottom: 28px; } }
@media (min-width: 1000px) {
  .foco { grid-template-columns: minmax(0, 1.32fr) minmax(330px, 1fr); gap: 20px; align-items: start; }
  .foco__escena { margin: 0; padding-top: 22px; border-radius: 38px; overflow: hidden; }
  .foco__escena > .cielo { height: 100%; }
  .foco__tope { padding: 0 22px 0 28px; }
  .foco__tope h1 { font-size: 1.875rem; }
  .foco__reloj { width: 372px; margin-top: 168px; --cifra: 94px; }
  .foco__compa { width: 62%; top: -58%; }
  .foco__objeto { width: 104px; }
  .foco__objeto.es-izq { left: -76px; }
  .foco__objeto.es-der { right: -76px; }
  .foco__mesa { gap: 18px; margin-top: -112px; padding: 136px 28px 30px; border-radius: 38px 38px 0 0; background: var(--lau-superficie); }
  .foco__ciclos .tomate { width: 36px; }
  /* El enfoque ocupa el centro, sin nada a los lados */
  .es-vivo, .foco--recuperar { grid-template-columns: minmax(0, 760px); justify-content: center; }
  .es-vivo .foco__tope { padding: 0; text-align: center; }
  .es-vivo .foco__reloj { width: 376px; margin-top: 198px; --cifra: 104px; }
  .es-vivo .foco__escena { overflow: visible; }
  .es-vivo .foco__mesa { background: transparent; }
}
@media (prefers-reduced-motion: reduce) { .foco__ciclos .recien { animation: none; } .foco__mesa, .foco__tope { transition: none; } }
</style>
