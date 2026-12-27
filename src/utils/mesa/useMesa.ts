/**
 * La mesa donde estás. Vive mientras estés sentado, aunque cambies de pantalla: escucha el canal, da señales de vida y le avisa
 * a tu temporizador cuándo empieza y termina cada bloque.
 */
import { computed, reactive, ref, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { mesasService } from '@/services/mesasService'
import { escucharMesa } from '@/services/mesaRealtime'
import type { CambioMesa, DatosAbrir, FotoMesa, GestoMesa, ResumenMesa } from '@/types/mesa'
import { mostrarAviso, meTocaAvisar } from '../estudio/alarma'
import { timbre, timbreActivo } from '../estudio/audio'
import { study } from '../useStudy'
import { decidir, marcaDeBloque } from './cronometro'
import { ahoraServidor } from './horaServidor'
import { segundosEnVivo } from './arbol'
import { momentoDeMesa } from './reloj'

export type Ocurrencia = ({ clase: 'cambio' } & CambioMesa) | ({ clase: 'gesto' } & GestoMesa)
/** También la lee App.vue: al abrir la app, si estabas en una mesa se recupera tu lugar */
const CLAVE = 'lau_mesa', AVISO_VUELTA = 83012
const LATIDO = { enLinea: 60000, sinLinea: 5000 } // sin canal, preguntar seguido hace de tiempo real

const estado = reactive({ mesa: null as FotoMesa | null, amigos: [] as ResumenMesa[], cargada: false, enLinea: true })
const ahora = ref(ahoraServidor())
const momento = computed(() => (estado.mesa ? momentoDeMesa(estado.mesa, ahora.value) : null))
const yo = computed(() => estado.mesa?.miembros.find((m) => m.id === study.accountId.value) ?? null)
const soyAnfitrion = computed(() => Boolean(estado.mesa) && estado.mesa!.anfitrion_id === study.accountId.value)
/** Lo que se ve nunca baja: si alguien pausa, lo que ya llevaba se confirma al cerrar su bloque */
const segundos = ref(0)
watch([() => estado.mesa, ahora], ([m], [antes]) => { segundos.value = Math.max(m && m.codigo === antes?.codigo ? segundos.value : 0, m ? segundosEnVivo(m, ahora.value) : 0) })

const oyentes = new Set<(o: Ocurrencia) => void>()
const contar = (o: Ocurrencia) => oyentes.forEach((f) => f(o))
const estuvo = ref('') // marca del último bloque donde se intentó sumar
let tic: ReturnType<typeof setInterval> | null = null, soltarCanal: (() => void) | null = null
let ultimoLatido = 0, ocupado = false

/* ---- Entrar y salir ---- */
function aplicar(foto: FotoMesa) {
  const actual = estado.mesa
  if (actual?.codigo === foto.codigo && foto.hecha_en < actual.hecha_en) return // llegó tarde: ya hay una más nueva
  if (foto.cerrada || !foto.miembros.some((m) => m.id === study.accountId.value)) return soltar()
  estado.mesa = foto
  if (actual?.codigo !== foto.codigo) conectar(foto.codigo)
}
function conectar(codigo: string) {
  desconectar()
  localStorage.setItem(CLAVE, codigo)
  soltarCanal = escucharMesa(codigo, {
    cambio: (c) => { const era = estado.mesa?.codigo; aplicar(c.mesa); if (era === c.mesa.codigo) contar({ clase: 'cambio', ...c }) },
    gesto: (g) => contar({ clase: 'gesto', ...g }),
    enLinea: (si) => { const antes = estado.enLinea; estado.enLinea = si; if (!antes && si) void latir() }, // al volver, ponerse al día
  })
  tic = setInterval(latirReloj, 500)
  document.addEventListener('visibilitychange', alVolver)
  latirReloj()
}
function desconectar() {
  if (tic) clearInterval(tic)
  soltarCanal?.()
  tic = soltarCanal = null
  document.removeEventListener('visibilitychange', alVolver)
}
function soltar() {
  desconectar()
  localStorage.removeItem(CLAVE)
  estado.mesa = null
  void programarVuelta(null)
}
const alVolver = () => { if (document.visibilityState === 'visible') void latir() }

/* ---- El pulso ---- */
function latirReloj() {
  ahora.value = ahoraServidor()
  if (!estado.mesa) return
  if (Date.now() - ultimoLatido > (estado.enLinea ? LATIDO.enLinea : LATIDO.sinLinea)) void latir()
  void acompasar()
}
async function latir() {
  const codigo = estado.mesa?.codigo
  if (!codigo) return
  ultimoLatido = Date.now()
  try {
    const foto = await mesasService.latido(codigo)
    if (estado.mesa?.codigo === codigo) aplicar(foto)
  } catch (e) {
    if ([403, 404, 410].includes((e as { status?: number }).status ?? 0) && estado.mesa?.codigo === codigo) soltar() // ya no hay lugar para vos
  }
}
/** Un paso por vez: el temporizador no recibe una orden nueva hasta terminar la anterior */
async function acompasar() {
  const mesa = estado.mesa, m = momento.value
  if (ocupado || !mesa || !study.ready.value || study.busy.value) return
  const marca = m ? marcaDeBloque(mesa.codigo, mesa.empezo_en, m.bloque) : ''
  const paso = decidir({ momento: m, timer: study.timer, yaEstuvo: estuvo.value === marca })
  if (!paso) return
  ocupado = true
  try {
    if (paso === 'empezar') { estuvo.value = marca; await study.start(mesa.codigo) } else await study.finish()
  } finally { ocupado = false }
}

/* Lo que hacés con tu temporizador, desde cualquier pantalla, se refleja en tu lugar */
watch(() => (study.timer.session?.ends_at ? study.timer.status : null), (s, antes) => {
  if (estado.mesa && (s === 'paused' || antes === 'paused')) void mesasService.pausa(estado.mesa.codigo, s === 'paused').then(aplicar).catch(() => {})
})
/* Cambio de fase: el fin del bloque ya lo anuncia el temporizador; la vuelta del descanso, la mesa */
watch(() => (momento.value ? `${momento.value.fase}:${momento.value.bloque}` : null), (_, antes) => {
  const m = momento.value, mesa = estado.mesa
  if (!m || !mesa) return void programarVuelta(null)
  if (m.fase === 'enfoque') {
    if (antes && ahora.value - m.empieza < 5000 && meTocaAvisar(marcaDeBloque(mesa.codigo, mesa.empezo_en, m.bloque))) {
      if (timbreActivo()) timbre('break')
      if (!Capacitor.isNativePlatform()) mostrarAviso(`«${mesa.nombre}» arrancó`, 'Tu mesa empezó un bloque de enfoque.')
    }
    void programarVuelta(null)
  } else if (m.fase !== 'cuenta') void programarVuelta(m.termina)
})
async function programarVuelta(cuando: number | null) {
  if (!Capacitor.isNativePlatform()) return
  try {
    await LocalNotifications.cancel({ notifications: [{ id: AVISO_VUELTA }] })
    if (cuando && (await LocalNotifications.checkPermissions()).display === 'granted') {
      await LocalNotifications.schedule({ notifications: [{ id: AVISO_VUELTA, title: 'Tu mesa vuelve a arrancar', body: 'Se terminó el descanso. Te esperan.', schedule: { at: new Date(cuando - ahoraServidor() + Date.now()), allowWhileIdle: true } }] })
    }
  } catch { /* sin avisos la mesa funciona igual */ }
}
watch(study.accountId, () => { soltar(); Object.assign(estado, { amigos: [], cargada: false }) })

/* ---- Lo que se puede hacer ---- */
const codigoActual = () => { if (!estado.mesa) throw new Error('Ya no estás en esta mesa.'); return estado.mesa.codigo }
const conFoto = async (pedido: Promise<FotoMesa>) => aplicar(await pedido)
export const mesas = {
  estado, ahora, momento, yo, soyAnfitrion, segundos,
  /** Verdadero si dejaste este bloque y podés volver a sumarte */
  puedeSumarse: computed(() => momento.value?.fase === 'enfoque' && !study.timer.session && !study.timer.pending && estuvo.value !== ''),
  async cargar() {
    const { mia, amigos } = await mesasService.todas()
    estado.amigos = amigos
    estado.cargada = true
    if (mia) aplicar(mia); else if (estado.mesa) soltar()
  },
  async abrir(datos: DatosAbrir) { const foto = await mesasService.abrir(datos); aplicar(foto); return foto.codigo },
  sentarse: (codigo: string, tema: string | null) => conFoto(mesasService.sentarse(codigo, tema)),
  async levantarse() {
    const codigo = codigoActual()
    if (study.timer.session?.ends_at) await study.finish()
    soltar()
    await mesasService.levantarse(codigo)
  },
  arrancar: () => conFoto(mesasService.arrancar(codigoActual())),
  detener: () => conFoto(mesasService.detener(codigoActual())),
  ajustar: (datos: Partial<DatosAbrir>) => conFoto(mesasService.ajustar(codigoActual(), datos)),
  gesto: (tipo: string, para: number | null) => mesasService.gesto(codigoActual(), tipo, para),
  /** Volver a sumarse después de haber terminado antes */
  async sumarse() { if (study.timer.status === 'idle') await study.start(codigoActual()) },
  alOcurrir(oyente: (o: Ocurrencia) => void) { oyentes.add(oyente); return () => { oyentes.delete(oyente) } },
}
