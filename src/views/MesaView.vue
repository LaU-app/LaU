<template>
  <ion-page class="estudio mesa-pagina" :class="{ 'estudio--enfocado': enBloque }">
    <ion-content>
      <main class="es-marco es-cielo mesa" :data-cielo="cielo">
        <template v-if="mesa && sentado">
          <CieloEstudio class="mesa__cielo" :clase="cielo" />
          <header class="mesa__tope">
            <button type="button" class="lau-icono" aria-label="Volver a Enfoque" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
            <div class="crece"><h1 class="es-corta">{{ mesa.nombre }}</h1><p role="status">{{ linea }}</p></div>
            <button type="button" class="lau-icono" aria-label="Invitar" @click="hojaAbierta = 'invitar'"><ion-icon :icon="personAddOutline" aria-hidden="true" /></button>
            <button type="button" class="lau-icono" aria-label="Opciones de la mesa" @click="opciones"><ion-icon :icon="ellipsisHorizontal" aria-hidden="true" /></button>
          </header>

          <EscenaMesa ref="escena" :mesa="mesa" :momento="momento" :ahora="ahora" :segundos="segundos" :yo="yo!.id" :elegido="elegido" :con-lugar="!enBloque" @tocar="tocar" @invitar="hojaAbierta = 'invitar'">
            <DialReloj :minutos="minutos" :editable="!momento && soyAnfitrion" :avance="avance" @mover="previa = $event" @elegir="elegirMinutos">
              <Transition name="numero" mode="out-in"><b v-if="cuenta" :key="cuenta" class="mesa__cuenta" aria-live="assertive">{{ cuenta }}</b><div v-else role="timer" :aria-label="`${linea}: ${reloj}`"><StudyClock :value="reloj" /></div></Transition>
              <span class="mesa__pie">{{ pie }}</span>
            </DialReloj>
          </EscenaMesa>

          <div class="mesa__hoja">
            <p class="mesa__flores"><svg viewBox="-14 -14 28 28" aria-hidden="true"><use href="#maquilishuat-flor" /></svg><span v-if="flores"><b>{{ flores }}</b> {{ flores === 1 ? 'flor' : 'flores' }} · {{ formatStudyTime(Math.floor(segundos)) }} entre todos</span><span v-else>La primera flor abre a los {{ MINUTOS_POR_FLOR }} minutos</span></p>
            <Transition name="es-cambio" mode="out-in">
              <div :key="etapa" class="mesa__etapa">
                <template v-if="etapa === 'espera'">
                  <button v-if="soyAnfitrion" type="button" class="mesa__principal es-principal" :disabled="ocupado" @click="hacer(mesas.arrancar)"><ion-icon :icon="play" aria-hidden="true" />{{ mesa.miembros.length > 1 ? 'Arrancar juntos' : 'Arrancar' }}</button>
                  <p v-else class="mesa__aguarda">{{ nombreCorto(anfitrion?.name ?? 'Quien abrió la mesa') }} da la salida. Acomodate.</p>
                  <p class="es-suave">{{ mesa.ritmo.enfoque }} min de enfoque · {{ mesa.ritmo.corto }} de descanso{{ soyAnfitrion ? '. Girá el aro para cambiarlo.' : '' }}</p>
                </template>
                <template v-else-if="etapa === 'enfoque'">
                  <FraseEstudio :semilla="`${mesa.codigo}:${momento!.bloque}`" />
                  <button v-if="timer.status === 'recovery'" type="button" class="mesa__principal es-principal" :disabled="busy" @click="study.recover()">Seguir en este dispositivo</button>
                  <button v-else-if="timer.status === 'paused'" type="button" class="mesa__principal es-principal" :disabled="busy" @click="study.resume()"><ion-icon :icon="play" aria-hidden="true" />Ya volví</button>
                  <button v-else-if="puedeSumarse" type="button" class="mesa__principal es-principal" :disabled="busy" @click="mesas.sumarse()">Sumarme otra vez</button>
                  <button v-else type="button" class="mesa__principal es-principal es-neutro" :disabled="busy || timer.status !== 'running'" @click="study.pause()"><ion-icon :icon="pause" aria-hidden="true" />Me levanto un momento</button>
                </template>
                <p v-else-if="etapa === 'descanso'" class="mesa__aguarda">{{ momento!.fase === 'largo' ? 'Descanso largo: se lo ganaron.' : 'Ahora sí, a platicar.' }}</p>
                <p v-else class="mesa__aguarda">Respirá hondo. Arrancan todos a la vez.</p>
              </div>
            </Transition>
            <GestosMesa v-if="mesa.miembros.length > 1 || etapa === 'descanso'" :para="elegidoNombre" :frases="etapa !== 'enfoque'" @mandar="mandar" @todos="elegido = null" />
            <SonidoAmbiente v-if="etapa === 'enfoque'" class="mesa__sonido" />
            <p v-if="aviso" class="lau-error" role="alert">{{ aviso }}</p>
            <button type="button" class="es-enlace mesa__salir" @click="levantarme"><ion-icon :icon="exitOutline" aria-hidden="true" />Levantarme de la mesa</button>
          </div>
        </template>
        <template v-else-if="visita">
          <CieloEstudio class="mesa__cielo es-puerta" :clase="cielo" />
          <button type="button" class="lau-icono mesa__atras" aria-label="Volver" @click="volver"><ion-icon :icon="arrowBack" aria-hidden="true" /></button>
          <PuertaMesa :mesa="visita" :momento="momentoVisita" :ahora="ahoraVisita" :con-enfoque="study.focusActive.value && !timer.session?.ends_at" :ocupado="ocupado" :error="aviso" @sentarse="sentarme" />
        </template>
        <p v-else-if="cargando" class="mesa__espera" role="status">Buscando la mesa…</p>
        <EstadoVacio v-else :titulo="sinMesa ? 'Esa mesa ya se levantó' : 'No pudimos abrir la mesa'" :texto="sinMesa ? 'Se cierra cuando todos se van. Podés abrir una nueva desde Enfoque.' : aviso" :accion="sinMesa ? 'Ir a Enfoque' : 'Reintentar'" pieza="taza" @accion="sinMesa ? router.replace('/tabs/study') : cargar()" />
      </main>
    </ion-content>
    <HojaEstudio v-if="hojaAbierta === 'invitar' && mesa" titulo="Invitar a la mesa" @cerrar="hojaAbierta = null"><InvitarMesa :mesa="mesa" /></HojaEstudio>
    <HojaEstudio v-if="hojaAbierta === 'ajustes' && mesa" ref="hoja" titulo="Ajustar la mesa" @cerrar="hojaAbierta = null"><FormaMesa :inicial="comoDatos(mesa)" boton="Guardar" :con-ritmo="!momento" :ocupado="ocupado" :error="aviso" @listo="ajustar" /></HojaEstudio>
  </ion-page>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonContent, IonIcon, IonPage, actionSheetController, alertController, onIonViewDidLeave, onIonViewWillEnter } from '@ionic/vue'
import { arrowBack, ellipsisHorizontal, exitOutline, pause, personAddOutline, play } from 'ionicons/icons'
import EstadoVacio from '@/components/lau/EstadoVacio.vue'
import CieloEstudio from '@/components/study/CieloEstudio.vue'
import DialReloj from '@/components/study/DialReloj.vue'
import FraseEstudio from '@/components/study/FraseEstudio.vue'
import HojaEstudio from '@/components/study/HojaEstudio.vue'
import SonidoAmbiente from '@/components/study/SonidoAmbiente.vue'
import StudyClock from '@/components/study/StudyClock.vue'
import EscenaMesa from '@/components/study/mesa/EscenaMesa.vue'
import FormaMesa from '@/components/study/mesa/FormaMesa.vue'
import GestosMesa from '@/components/study/mesa/GestosMesa.vue'
import InvitarMesa from '@/components/study/mesa/InvitarMesa.vue'
import PuertaMesa from '@/components/study/mesa/PuertaMesa.vue'
import { mesasService } from '@/services/mesasService'
import type { DatosAbrir, FotoMesa } from '@/types/mesa'
import { apagarSiNoHaySesion } from '@/utils/estudio/ambiente'
import { cieloDeHora, horaLocal, type Cielo } from '@/utils/estudio/cielo'
import { lluvia } from '@/utils/estudio/fiesta'
import { pulso } from '@/utils/estudio/pantalla'
import { MINUTOS_POR_FLOR, floresDe } from '@/utils/mesa/arbol'
import { estadoDe, nombreCorto } from '@/utils/mesa/estado'
import { ahoraServidor } from '@/utils/mesa/horaServidor'
import { enReloj, momentoDeMesa } from '@/utils/mesa/reloj'
import { mesas, type Ocurrencia } from '@/utils/mesa/useMesa'
import { formatStudyTime } from '@/utils/studyTimer'
import { avisar } from '@/utils/useAvisos'
import { study } from '@/utils/useStudy'
import '@/components/study/estudio.css'

const route = useRoute(), router = useRouter()
const codigo = String(route.params.codigo ?? '').toUpperCase()
const { estado, momento, ahora, yo, soyAnfitrion, segundos, puedeSumarse } = mesas
const { timer, busy } = study
const visita = ref<FotoMesa | null>(null), cargando = ref(true), sinMesa = ref(false), ocupado = ref(false), aviso = ref('')
const hojaAbierta = ref<'invitar' | 'ajustes' | null>(null), hoja = ref<InstanceType<typeof HojaEstudio> | null>(null), escena = ref<InstanceType<typeof EscenaMesa> | null>(null)
const mesa = computed(() => (estado.mesa?.codigo === codigo ? estado.mesa : null)), sentado = computed(() => Boolean(mesa.value && yo.value))
const anfitrion = computed(() => mesa.value?.miembros.find((m) => m.id === mesa.value!.anfitrion_id))

/* ---- En qué momento está la mesa ---- */
const etapa = computed(() => (!momento.value ? 'espera' : momento.value.fase === 'enfoque' ? 'enfoque' : momento.value.fase === 'cuenta' ? 'cuenta' : 'descanso'))
const enBloque = computed(() => sentado.value && etapa.value === 'enfoque')
const cielo = computed<Cielo>(() => (!sentado.value ? cieloDeHora(horaLocal()) : enBloque.value ? 'foco' : momento.value?.fase === 'corto' ? 'corto' : momento.value?.fase === 'largo' ? 'largo' : cieloDeHora(horaLocal())))
const previa = ref<number | null>(null)
const minutos = computed(() => previa.value ?? mesa.value?.ritmo.enfoque ?? 25)
const falta = computed(() => (momento.value ? momento.value.termina - ahora.value : minutos.value * 60000))
const reloj = computed(() => enReloj(falta.value))
const avance = computed(() => (!momento.value ? 1 : etapa.value === 'cuenta' ? 1 : falta.value / (momento.value.termina - momento.value.empieza)))
const cuenta = computed(() => (etapa.value === 'cuenta' ? Math.min(5, Math.max(1, Math.ceil(falta.value / 1000))) : 0))
const pie = computed(() => ({ espera: soyAnfitrion.value ? 'Girá el aro' : 'por bloque', cuenta: '', enfoque: `Bloque ${momento.value?.bloque}`, descanso: 'para volver' })[etapa.value])
const linea = computed(() => {
  const m = mesa.value
  if (!m) return ''
  const n = m.miembros.filter((p) => estadoDe(p, momento.value, ahora.value) === 'enfoque').length
  return !estado.enLinea ? 'Reconectando…' : novedad.value ? novedad.value : { espera: m.miembros.length === 1 ? 'Por ahora, solo vos' : `${m.miembros.length} en la mesa`, cuenta: '¡Ya casi!', enfoque: n === 1 ? '1 persona en enfoque' : `${n} en enfoque`, descanso: momento.value?.fase === 'largo' ? 'Descanso largo' : 'Descanso' }[etapa.value]
})
const flores = computed(() => floresDe(segundos.value))
/** Quién llega o se va se cuenta arriba, un momento, sin tapar nada */
const novedad = ref('')
let borrarNovedad: ReturnType<typeof setTimeout> | undefined
function contar(texto: string) { novedad.value = texto; clearTimeout(borrarNovedad); borrarNovedad = setTimeout(() => { novedad.value = '' }, 3500) }
watch(cuenta, (n) => { if (n) pulso(n === 1) })

/* ---- Entrar ---- */
const momentoVisita = computed(() => (visita.value ? momentoDeMesa(visita.value, ahoraVisita.value) : null)), ahoraVisita = ref(ahoraServidor())
let ronda: ReturnType<typeof setInterval> | undefined
async function cargar() {
  if (sentado.value) { cargando.value = false; return }
  cargando.value = !visita.value
  aviso.value = ''
  try {
    if (!estado.cargada) await mesas.cargar()
    if (!sentado.value) { const m = await mesasService.ver(codigo); sinMesa.value = m.cerrada; visita.value = m.cerrada ? null : m }
  } catch (e) {
    sinMesa.value = (e as { status?: number }).status === 404
    visita.value = null
    aviso.value = (e as Error).message
  } finally { cargando.value = false }
}
async function hacer(accion: () => Promise<unknown>) {
  ocupado.value = true
  aviso.value = ''
  try { await accion(); return true } catch (e) { aviso.value = (e as Error).message; return false } finally { ocupado.value = false }
}
const sentarme = (tema: string | null) => hacer(async () => {
  if (study.focusActive.value && !timer.session?.ends_at) await study.finish()
  await mesas.sentarse(codigo, tema)
  visita.value = null
})
const volver = () => { void router.replace('/tabs/study') }

/* ---- En la mesa ---- */
let guardar: ReturnType<typeof setTimeout> | undefined
function elegirMinutos(m: number) { previa.value = m; clearTimeout(guardar); guardar = setTimeout(async () => { await hacer(() => mesas.ajustar({ enfoque_min: m })); previa.value = null }, 450) }
const comoDatos = (m: FotoMesa): DatosAbrir => ({ nombre: m.nombre, visible: m.visible, enfoque_min: m.ritmo.enfoque, corto_min: m.ritmo.corto, largo_min: m.ritmo.largo, ciclos: m.ritmo.ciclos })
const ajustar = async (d: DatosAbrir) => { if (await hacer(() => mesas.ajustar(momento.value ? { nombre: d.nombre, visible: d.visible } : d))) hoja.value?.cerrar() }
const elegido = ref<number | null>(null)
const elegidoNombre = computed(() => { const p = mesa.value?.miembros.find((m) => m.id === elegido.value); return p ? nombreCorto(p.name) : null })
function tocar(id: number) {
  if (id === yo.value?.id) return escena.value?.festejar(id)
  elegido.value = elegido.value === id ? null : id
}
/** Se ve al instante y, si no llegó, se avisa */
function mandar(tipo: string) {
  const para = elegidoNombre.value ? elegido.value : null
  escena.value?.recibir({ de: yo.value!.id, para, tipo })
  mesas.gesto(tipo, para).catch((e) => avisar(e.message, { error: true }))
}
const TEXTOS: Partial<Record<string, (n: string) => string>> = { llego: (n) => `${n} se sentó`, se_fue: (n) => `${n} se levantó`, arranco: (n) => `${n} dio la salida`, detuvo: (n) => `${n} detuvo la mesa` }
const soltar = mesas.alOcurrir((o: Ocurrencia) => {
  if (!enPantalla) return
  if (o.clase === 'gesto') { if (o.de !== yo.value?.id) escena.value?.recibir(o); return }
  if (o.quien === yo.value?.id) return
  const quien = o.mesa.miembros.find((m) => m.id === o.quien)?.name ?? nombres.get(o.quien ?? 0)
  if (quien && TEXTOS[o.motivo]) contar(TEXTOS[o.motivo]!(nombreCorto(quien)))
  if (o.motivo === 'llego' && o.quien) escena.value?.saludar(o.quien)
  if (o.motivo === 'bloque' && o.quien) escena.value?.festejar(o.quien)
})
const nombres = new Map<number, string>() // para despedir a quien ya no está en la foto
watch(() => mesa.value?.miembros, (L) => L?.forEach((m) => nombres.set(m.id, m.name)), { immediate: true })
watch(etapa, (e, antes) => { elegido.value = null; if (enPantalla && antes === 'enfoque' && e === 'descanso') lluvia({ stickers: ['flor', 'estrella', 'flor', 'taza'], cantidad: 26 }) })

async function levantarme() {
  const alerta = await alertController.create({ header: '¿Levantarte de la mesa?', message: enBloque.value ? 'Lo que llevás estudiado queda guardado.' : 'Podés volver cuando quieras mientras quede alguien.', buttons: [{ text: 'Me quedo', role: 'cancel' }, { text: 'Levantarme', handler: () => { void mesas.levantarse().catch(() => {}); volver() } }] })
  await alerta.present()
}
async function opciones() {
  const botones = [{ text: 'Invitar', handler: () => { hojaAbierta.value = 'invitar' } }]
  if (soyAnfitrion.value) {
    botones.push({ text: 'Ajustar la mesa', handler: () => { hojaAbierta.value = 'ajustes' } })
    if (momento.value) botones.push({ text: 'Detener para todos', handler: () => { void hacer(mesas.detener) } })
  }
  const menu = await actionSheetController.create({ header: mesa.value?.nombre, buttons: [...botones, { text: 'Levantarme', handler: () => { void levantarme() } }, { text: 'Cancelar', role: 'cancel' }] })
  await menu.present()
}
let enPantalla = true
onMounted(() => { void cargar(); ronda = setInterval(() => { if (visita.value) ahoraVisita.value = ahoraServidor() }, 1000) })
onIonViewWillEnter(() => { enPantalla = true; void nextTick(cargar) })
onIonViewDidLeave(() => { enPantalla = false; elegido.value = null; apagarSiNoHaySesion() })
onBeforeUnmount(() => { clearInterval(ronda); clearTimeout(guardar); clearTimeout(borrarNovedad); soltar() })
</script>
<style scoped>
.mesa { position: relative; min-height: 100%; max-width: 720px; overflow-x: clip; } /* la copa del árbol se asoma, la pantalla no se corre */
.mesa__cielo { inset: 0 0 auto !important; height: calc(var(--ion-safe-area-top, 0px) + min(118px, 30vw) * 3.2 + 60px); }
.mesa__cielo.es-puerta { height: calc(var(--ion-safe-area-top, 0px) + 336px) !important; }
.mesa__tope { position: relative; z-index: 6; display: flex; align-items: center; gap: 4px; margin: 0 -8px; color: var(--cielo-tinta); }
.mesa__tope .crece { flex: 1; min-width: 0; padding: 0 6px; } .mesa__tope h1 { font-family: var(--lau-titular); font-size: 1.375rem; font-weight: 700; line-height: 1.2; } .mesa__tope p { font-weight: 600; }
.mesa__tope .lau-icono { background: var(--lau-superficie); color: var(--lau-tinta); box-shadow: var(--lau-sombra-1); }
.mesa__cuenta { display: block; font: 800 calc(var(--r) * 1.05)/1 'Reloj LaU', var(--lau-titular); }
.numero-enter-active { transition: transform 320ms var(--lau-asiento), opacity 120ms ease; } .numero-leave-active { transition: transform 120ms ease, opacity 120ms ease; }
.numero-enter-from { transform: scale(2.2); opacity: 0; } .numero-leave-to { transform: scale(0.4); opacity: 0; }
.mesa__pie { min-height: 1.3em; font-weight: 600; font-size: 0.9375rem; color: var(--lau-tinta-2); }
.mesa__hoja { position: relative; z-index: 1; display: grid; gap: 16px; margin: calc(min(118px, 30vw) * -0.8) -16px 0; padding: calc(min(118px, 30vw) * 0.8 + 18px) 16px 8px; border-radius: 34px 34px 0 0; background: var(--lau-papel); transition: background-color 500ms ease; }
.estudio--enfocado .mesa__hoja { background: transparent; }
.mesa__hoja > * { width: 100%; max-width: 440px; margin-inline: auto; }
.mesa__flores { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--lau-tinta-2); font-variant-numeric: tabular-nums; } .mesa__flores b { color: var(--lau-tinta); } .mesa__flores svg { width: 26px; fill: #ff7fb4; }
.mesa__etapa { display: grid; justify-items: center; gap: 12px; text-align: center; }
.mesa__aguarda { font-family: var(--lau-titular); font-weight: 700; font-size: 1.25rem; line-height: 1.3; text-wrap: balance; }
.mesa__principal.es-neutro { min-height: 54px; font-size: 1.125rem; }
.mesa__salir { justify-content: center; } .mesa__espera { padding-top: 90px !important; text-align: center; color: var(--lau-tinta-2); }
.mesa__atras { position: relative; z-index: 2; background: var(--lau-superficie); }
@media (max-height: 720px) and (max-width: 767px) { .mesa__cielo { height: calc(var(--ion-safe-area-top, 0px) + min(92px, 27vw) * 3 + 60px); } .mesa__hoja { gap: 12px; } }
@media (min-width: 768px) { .mesa__cielo { inset: 12px 0 auto !important; height: 480px; border-radius: 38px; } .mesa__hoja { margin: -110px -28px 0; padding: 140px 28px 12px; border-radius: 38px 38px 0 0; } .mesa__tope { padding-top: 6px; } }
@media (prefers-reduced-motion: reduce) { .numero-enter-active, .numero-leave-active, .mesa__hoja { transition: none; } }
</style>
