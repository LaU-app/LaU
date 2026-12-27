<template>
  <div v-if="tipoAbierto" class="editor" data-dialogo>
    <div class="editor__velo" @click="cerrarEditor" />
    <section ref="panel" class="editor__panel" role="dialog" aria-modal="true" aria-labelledby="editor-titulo">
      <header class="editor__cabeza">
        <button type="button" class="lau-icono" aria-label="Cerrar. Tu borrador se guarda" @click="cerrarEditor"><ion-icon :icon="close" aria-hidden="true" /></button>
        <h2 id="editor-titulo">{{ borrador.tipo === 'encuesta' ? 'Nueva encuesta' : 'Nuevo hilo' }}</h2>
        <button v-if="tieneContenido && !publicando" type="button" class="lau-boton lau-boton--texto editor__descartar" @click="descartar">Descartar</button>
        <button v-if="publicando" type="button" class="lau-boton lau-boton--borde" @click="cancelarEnvio">Cancelar</button>
        <button type="button" class="lau-boton lau-boton--primario" :disabled="publicando" :aria-describedby="error ? 'editor-error' : undefined" @click="publicar">{{ publicando ? (avance ? `${avance} %` : 'Publicando…') : 'Publicar' }}</button>
      </header>
      <div v-if="publicando" class="editor__avance" role="progressbar" aria-label="Subiendo" :aria-valuenow="avance ?? undefined" aria-valuemin="0" aria-valuemax="100"><span :style="{ transform: `scaleX(${(avance ?? 8) / 100})` }" /></div>

      <div class="editor__cuerpo">
        <div class="editor__campos">
          <p v-if="error" id="editor-error" class="lau-error editor__error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>
          <div class="editor__contexto">
            <label class="editor__dato"><span>En</span><input v-model="borrador.materia" type="text" list="editor-materias" :maxlength="LIMITES.materia" placeholder="Materia (opcional)" autocomplete="off" :disabled="borrador.tipo === 'encuesta'" /></label>
            <datalist id="editor-materias"><option v-for="m in materias" :key="m" :value="m" /></datalist>
            <label class="editor__dato"><span>Lo ven</span><select v-model="borrador.visibility"><option value="public">Todo el campus</option><option value="followers">Quienes me siguen</option></select></label>
          </div>

          <div class="editor__escribe">
            <Retrato :user="sesion.user" :lado="40" />
            <div class="editor__textos">
              <input ref="titulo" v-model="borrador.titulo" class="editor__titulo" type="text" :maxlength="borrador.tipo === 'encuesta' ? LIMITES.pregunta : LIMITES.titulo" :aria-label="borrador.tipo === 'encuesta' ? 'Pregunta de la encuesta' : 'Título, opcional'" :placeholder="borrador.tipo === 'encuesta' ? '¿Qué querés preguntar?' : 'Título (opcional)'" />
              <MentionInput v-if="borrador.tipo !== 'encuesta'" ref="texto" v-model="borrador.texto" :rows="borrador.tipo === 'texto' ? 5 : 2" placeholder="¿Qué estás pensando?" etiqueta="Texto del hilo" descrito-por="editor-limite" @enter="publicar" />
            </div>
          </div>
          <p v-if="borrador.tipo !== 'encuesta'" id="editor-limite" class="editor__limite" :class="{ 'esta-pasado': borrador.texto.length > tope }">{{ borrador.texto.length }} de {{ tope }}<span class="solo-lector"> caracteres</span></p>

          <div v-if="borrador.tipo === 'foto'" class="editor__adjunto">
            <figure v-if="vistaFoto"><img :src="vistaFoto" alt="Foto elegida" /><button type="button" class="lau-boton" @click="borrador.foto = null">Quitar foto</button></figure>
            <button v-else type="button" class="editor__elegir" style="--tono: var(--lau-foto)" @click="ponerFoto"><IconoTipo tipo="foto" /><b>Elegir una foto</b><span>JPG, PNG o WebP, hasta 20 MB</span></button>
          </div>
          <div v-else-if="borrador.tipo === 'archivo'" class="editor__adjunto">
            <div v-if="borrador.archivo" class="editor__archivo"><span aria-hidden="true">{{ extension(borrador.archivo.name) }}</span><p><b>{{ borrador.archivo.name }}</b>{{ peso(borrador.archivo.size) }}</p><button type="button" class="lau-icono" aria-label="Quitar archivo" @click="borrador.archivo = null"><ion-icon :icon="close" aria-hidden="true" /></button></div>
            <button v-else type="button" class="editor__elegir" style="--tono: var(--lau-archivo)" @click="ponerArchivo"><IconoTipo tipo="archivo" /><b>Elegir un archivo</b><span>PDF, Word o ZIP, hasta 5 MB</span></button>
          </div>
          <div v-else-if="borrador.tipo === 'musica'" class="editor__adjunto">
            <div v-if="borrador.cancion" class="editor__cancion"><TarjetaMusica :post="cancionBorrador" /><div><button type="button" class="lau-boton" @click="buscandoMusica = true">Cambiar</button><button type="button" class="lau-boton lau-boton--texto" @click="borrador.cancion = null">Quitar canción</button></div></div>
            <button v-else type="button" class="editor__elegir" style="--tono: var(--lau-musica)" @click="buscandoMusica = true"><IconoTipo tipo="musica" /><b>Buscar una canción</b><span>Por título o artista</span></button>
          </div>
          <fieldset v-else-if="borrador.tipo === 'encuesta'" class="editor__encuesta">
            <legend>Opciones</legend>
            <div v-for="(_, i) in borrador.opciones" :key="i" class="editor__opcion">
              <input v-model="borrador.opciones[i]" class="lau-entrada" type="text" :maxlength="LIMITES.opcion" :aria-label="`Opción ${i + 1}`" :placeholder="`Opción ${i + 1}`" />
              <button v-if="borrador.opciones.length > 2" type="button" class="lau-icono" :aria-label="`Quitar opción ${i + 1}`" @click="borrador.opciones.splice(i, 1)"><ion-icon :icon="close" aria-hidden="true" /></button>
            </div>
            <button v-if="borrador.opciones.length < 5" type="button" class="lau-boton lau-boton--texto" @click="agregarOpcion"><ion-icon :icon="add" aria-hidden="true" />Agregar opción</button>
            <label class="lau-campo"><span class="lau-campo__rotulo">Se puede votar durante</span><select v-model.number="borrador.horas" class="lau-entrada"><option :value="1">1 hora</option><option :value="6">6 horas</option><option :value="24">1 día</option><option :value="48">2 días</option><option :value="72">3 días</option></select></label>
          </fieldset>
        </div>

        <aside v-if="esAmplio" class="editor__vista" aria-label="Vista previa">
          <h3>Así se va a ver</h3>
          <div class="lau-hoja" inert><PollCard v-if="borrador.tipo === 'encuesta'" :poll="vistaEncuesta" /><HiloItem v-else :post="vistaHilo" /></div>
        </aside>
      </div>

      <div class="editor__tipos" role="group" aria-label="Tipo de publicación">
        <button v-for="t in tipos" :key="t.id" type="button" :aria-pressed="borrador.tipo === t.id" :style="{ '--tono': `var(--lau-${t.tono})` }" @click="borrador.tipo = t.id"><IconoTipo :tipo="t.id" />{{ t.texto }}</button>
      </div>
    </section>
    <MusicSearchModal v-if="buscandoMusica" :is-open="buscandoMusica" @close="buscandoMusica = false" @select="(c) => (borrador.cancion = c)" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { IonIcon, alertController, useBackButton } from '@ionic/vue'
import { useRoute, useRouter } from 'vue-router'
import { add, alertCircleOutline, close } from 'ionicons/icons'
import MentionInput from '@/components/MentionInput.vue'
import PollCard from '@/components/PollCard.vue'
import HiloItem from './HiloItem.vue'
import IconoTipo, { TIPOS_HILO } from './IconoTipo.vue'
import Retrato from './Retrato.vue'
import TarjetaMusica from './TarjetaMusica.vue'
import { LIMITES, useBorrador } from '@/utils/useBorrador'
import { salidaEditor, useEditor } from '@/utils/useEditor'
import { usePublicar } from '@/utils/usePublicar'
import { useDialogo } from '@/utils/useDialogo'
import { useFeed } from '@/utils/useFeed'
import { useSesion } from '@/utils/useSesion'
import { useTamano } from '@/utils/useTamano'
import { elegirArchivo, elegirFoto } from '@/utils/fotos'
import { extension, peso } from '@/utils/formato'
import { CURVAS, TIEMPO, abrirEnCirculo, animar, aparecer, desplegar, saltar, viajar } from '@/utils/movimiento'
import { cerrarMusica, reproductor } from '@/utils/reproductor'
import { avisar } from '@/utils/useAvisos'

const MusicSearchModal = defineAsyncComponent(() => import('@/components/MusicSearchModal.vue'))
const tipos = [{ id: 'texto', texto: 'Texto', tono: 'tinta' }, ...TIPOS_HILO]
const route = useRoute()
const router = useRouter()
const sesion = useSesion()
const { esAmplio } = useTamano()
const { borrador, tieneContenido, descartarBorrador, guardarYa } = useBorrador()
const { tipoAbierto, cerrarEditor } = useEditor()
const { enviar, cancelarEnvio, publicando, avance } = usePublicar()
const { estado: foro, cargarContexto } = useFeed()
const panel = ref(null)
const texto = ref(null)
const titulo = ref(null)
const error = ref('')
const buscandoMusica = ref(false)
const dialogo = useDialogo({ alCerrar: cerrarEditor })

const tope = computed(() => (borrador.tipo === 'texto' ? LIMITES.texto : LIMITES.descripcion))
const materias = computed(() => [...new Set([...(foro.contexto?.materias ?? []).map((m) => m.nombre)])])

const vistaFoto = ref(null)
watch(() => borrador.foto, (foto) => {
  if (vistaFoto.value) URL.revokeObjectURL(vistaFoto.value)
  vistaFoto.value = foto ? URL.createObjectURL(foto) : null
}, { immediate: true })

const cancionBorrador = computed(() => ({
  id: `borrador-${borrador.cancion.trackId}`, itunes_track_name: borrador.cancion.trackName, itunes_artist_name: borrador.cancion.artistName,
  itunes_artwork_url: borrador.cancion.artworkUrl100?.replace('100x100bb', '200x200bb'), itunes_preview_url: borrador.cancion.previewUrl,
}))
const vistaHilo = computed(() => ({
  id: 0, tipo: { foto: 'imagen', musica: 'musica', archivo: 'archivo' }[borrador.tipo] ?? 'texto', user: sesion.user, user_id: sesion.user?.id,
  titulo: borrador.titulo, texto: borrador.texto || (borrador.titulo ? '' : 'Lo que escribás aparece aquí.'), materia: borrador.materia, visibility: borrador.visibility, created_at: new Date().toISOString(),
  imagen_url: vistaFoto.value, archivo: borrador.archivo?.name, archivo_url: borrador.archivo ? '#' : null,
  itunes_track_name: borrador.cancion?.trackName || 'Tu canción', itunes_artist_name: borrador.cancion?.artistName, itunes_artwork_url: borrador.cancion?.artworkUrl100, itunes_preview_url: borrador.cancion?.previewUrl,
  utilidades_count: 0, comentarios_count: 0,
}))
const vistaEncuesta = computed(() => ({ id: 0, user: sesion.user, question: borrador.titulo || 'Tu pregunta', options: borrador.opciones.map((text, id) => ({ id, text: text || `Opción ${id + 1}` })), time_remaining: borrador.horas < 24 ? `Cierra en ${borrador.horas} h` : `Cierra en ${borrador.horas / 24} d` }))

function expandirDesdeCaja() {
  const el = panel.value
  const opciones = { duration: TIEMPO.cambio + 40, contenido: el.querySelector('.editor__cuerpo') }
  if (!salidaEditor.avatar) {
    // Desde el botón redondo de crear: se abre como un círculo que llena la pantalla
    saltar(opciones.contenido, { transform: 'translateY(60px)', opacity: 0 }, { con: 'suave', delay: 60 })
    return abrirEnCirculo(el, salidaEditor.rect)
  }
  // Tu avatar no se mueve de la caja en el primer cuadro; lo nuevo aparece mientras se abre
  desplegar(el, salidaEditor.rect, { ...opciones, radio: 22, ancla: { desde: salidaEditor.avatar, hasta: el.querySelector('.editor__escribe [data-retrato]') } })
  const titular = el.querySelector('.editor__titulo')
  animar(el.querySelector('.mencion'), [{ transform: `translateY(${-(titular?.offsetHeight ?? 0)}px)` }, { transform: 'none' }], { duration: opciones.duration, easing: CURVAS.desliza })
  for (const nuevo of el.querySelectorAll('.editor__cabeza, .editor__contexto, .editor__titulo, .editor__limite')) animar(nuevo, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: TIEMPO.cambio + 40 })
}

watch(tipoAbierto, async (tipo, antes) => {
  if (tipo && !antes) {
    error.value = ''
    if (tipo !== 'texto' || !tieneContenido.value) borrador.tipo = tipo
    if (!foro.contexto) cargarContexto()
    const desde = document.activeElement
    await nextTick()
    dialogo.abrir(panel.value, desde?.closest?.('[data-caja-crear]') ? desde : document.activeElement)
    // La caja se expande en 240 ms; el foco y el cursor pasan de inmediato, sin esperar
    if (salidaEditor.rect && esAmplio.value) viajar(panel.value, salidaEditor.rect, { duration: TIEMPO.cambio })
    else if (salidaEditor.rect) expandirDesdeCaja()
    else animar(panel.value, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: TIEMPO.cambio })
    const campo = borrador.tipo === 'encuesta' ? titulo.value : texto.value?.el
    campo?.focus({ preventScroll: true })
    if (salidaEditor.cursor !== null) campo?.setSelectionRange?.(salidaEditor.cursor, salidaEditor.cursor)
    salidaEditor.rect = salidaEditor.cursor = salidaEditor.avatar = null
  } else if (!tipo && antes) {
    dialogo.cerrar()
    if (String(reproductor.post?.id).startsWith('borrador')) cerrarMusica() // la prueba no sigue sonando sin su tarjeta
    guardarYa().catch(() => {})
  }
}, { immediate: true, flush: 'post' })
watch(() => [borrador.tipo, borrador.texto, borrador.titulo, borrador.foto, borrador.archivo], () => (error.value = ''))

// El adjunto aparece en su lugar al cambiar de tipo o al elegirlo
watch(() => [borrador.tipo, borrador.foto, borrador.archivo, borrador.cancion], () => tipoAbierto.value && aparecer(panel.value?.querySelector('.editor__adjunto, .editor__encuesta')), { flush: 'post' })

useBackButton(120, (sigue) => (tipoAbierto.value ? cerrarEditor() : sigue()))

async function ponerFoto() {
  try {
    borrador.foto = (await elegirFoto({ max: LIMITES.foto })) ?? borrador.foto
  } catch (e) {
    error.value = e.message
  }
}
async function ponerArchivo() {
  const f = await elegirArchivo('.pdf,.doc,.docx,.zip')
  if (!f) return
  if (!/\.(pdf|docx?|zip)$/i.test(f.name)) error.value = 'Solo se aceptan archivos PDF, Word o ZIP.'
  else if (f.size > LIMITES.archivo) error.value = `Ese archivo pesa ${peso(f.size)} y el máximo es 5 MB.`
  else borrador.archivo = f
}
function agregarOpcion() {
  borrador.opciones.push('')
  nextTick(() => panel.value.querySelectorAll('.editor__opcion input').item(borrador.opciones.length - 1).focus())
}

async function publicar() {
  if (publicando.value) return
  error.value = ''
  const r = await enviar()
  if (r.ok) {
    cerrarEditor()
    avisar(r.encuesta ? 'Encuesta publicada' : 'Publicado', r.hilo ? { accion: { texto: 'Ver', alTocar: () => { router.push(`/tabs/post/${r.hilo.id}`) } } } : {})
    if (route.path === '/tabs/tab1' && r.hilo) window.dispatchEvent(new CustomEvent('lau-subir', { detail: { publicado: r.hilo } }))
  } else if (r.cancelado) avisar('Envío cancelado. Tu borrador sigue aquí.')
  else if (r.error) error.value = r.error.message
}

async function descartar() {
  const alerta = await alertController.create({
    header: '¿Descartar el borrador?', message: 'Se borra lo que escribiste y lo que adjuntaste.',
    buttons: [{ text: 'Seguir editando', role: 'cancel' }, { text: 'Descartar', role: 'destructive', handler: async () => { await descartarBorrador(); cerrarEditor() } }],
  })
  await alerta.present()
}
onBeforeUnmount(() => vistaFoto.value && URL.revokeObjectURL(vistaFoto.value))
</script>

<style scoped>
.editor { position: absolute; inset: 0; z-index: 1000; }
.editor__velo { display: none; }
.editor__panel { display: flex; flex-direction: column; width: 100%; height: 100%; background: var(--lau-superficie); }
.editor__cabeza { display: flex; align-items: center; gap: 4px; padding: calc(6px + var(--ion-safe-area-top, 0px)) 12px 6px 6px; border-bottom: 1px solid var(--lau-linea); }
.editor__cabeza h2 { flex: 1; min-width: 0; font-size: 1.1875rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.editor__descartar { color: var(--lau-tinta-2); padding-inline: 10px; }
.editor__avance { height: 3px; background: var(--lau-linea); }
.editor__avance span { display: block; height: 100%; background: var(--lau-accion); transform-origin: 0 50%; transition: transform 160ms linear; }
.editor__cuerpo { flex: 1; min-height: 0; overflow-y: auto; }
.editor__campos { padding: 8px 16px 20px; }
.editor__error { margin: 4px 0 8px; padding: 10px 12px; border-radius: var(--lau-r-1); background: var(--lau-peligro-suave); }
.editor__contexto { display: flex; flex-wrap: wrap; gap: 0 20px; border-bottom: 1px solid var(--lau-linea); margin-bottom: 12px; }
.editor__dato { display: flex; align-items: center; gap: 8px; min-height: 48px; flex: 1 1 200px; min-width: 0; color: var(--lau-tinta-2); }
.editor__dato span { flex: none; }
.editor__dato :is(input, select) { flex: 1; min-width: 0; min-height: 44px; padding: 0; border: 0; background: transparent; color: var(--lau-tinta); font-weight: 650; }
.editor__dato select option { color: #172033; background: #fff; }
.editor__dato input::placeholder { color: var(--lau-tinta-3); font-weight: 400; opacity: 1; }
.editor__escribe { display: flex; gap: 12px; }
.editor__textos { flex: 1; min-width: 0; }
.editor__titulo { width: 100%; min-height: 44px; padding: 0; border: 0; background: none; color: var(--lau-tinta); font-family: var(--lau-titular); font-size: 1.25rem; font-weight: 650; }
.editor__titulo:focus-visible { outline: none; box-shadow: 0 2px 0 var(--lau-accion); }
.editor__titulo::placeholder { color: var(--lau-tinta-3); opacity: 1; font-weight: 500; }
.editor__limite { margin: 4px 0 0; text-align: right; font-size: 0.875rem; color: var(--lau-tinta-3); font-variant-numeric: tabular-nums; }
.editor__limite.esta-pasado { color: var(--lau-peligro); font-weight: 650; }
.editor__adjunto { margin: 12px 0 0 52px; }
.editor__adjunto figure { display: grid; justify-items: start; gap: 8px; margin: 0; }
.editor__adjunto figure img { max-width: 100%; max-height: 320px; border-radius: var(--lau-r-2); }
.editor__elegir { display: grid; justify-items: center; gap: 2px; width: 100%; padding: 22px 16px; border: 2px dashed var(--tono); border-radius: var(--lau-r-2); background: transparent; color: var(--lau-tinta); cursor: pointer; }
.editor__elegir .icono-tipo { width: 2rem; height: 2rem; margin-bottom: 4px; }
.editor__cancion { display: grid; gap: 8px; }
.editor__cancion > div:last-child { display: flex; gap: 4px; }
.editor__elegir span { color: var(--lau-tinta-2); font-size: 0.9375rem; }
.editor__archivo { display: flex; align-items: center; gap: 12px; padding: 8px; border-radius: var(--lau-r-2); background: var(--lau-archivo-suave); }
.editor__archivo > span { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 9px; background: var(--lau-archivo); color: #0b2413; font-weight: 700; font-size: 0.8125rem; }
.editor__archivo p { flex: 1; min-width: 0; margin: 0; display: grid; line-height: 1.3; color: var(--lau-tinta-2); }
.editor__archivo b { color: var(--lau-tinta); overflow-wrap: anywhere; }
.editor__encuesta { display: grid; gap: 10px; margin: 12px 0 0 52px; padding: 0; border: 0; justify-items: start; }
.editor__encuesta > * { width: 100%; }
.editor__encuesta > .lau-boton { width: auto; }
.editor__encuesta legend { padding: 0; margin-bottom: 8px; font-weight: 650; }
.editor__opcion { display: flex; gap: 4px; align-items: center; }
.editor__vista { display: none; }
.editor__tipos { display: flex; gap: 2px; padding: 4px 6px calc(4px + env(safe-area-inset-bottom)); border-top: 1px solid var(--lau-linea); overflow-x: auto; scrollbar-width: none; }
.editor__tipos button { flex: 1 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 60px; min-height: 52px; padding: 4px 6px; border: 0; border-radius: var(--lau-r-1); background: none; color: var(--lau-tinta-2); font-size: 0.8125rem; font-weight: 600; cursor: pointer; }
.editor__tipos button { transition: background-color var(--lau-t-toque) ease, transform var(--lau-t-toque) var(--lau-curva); }
.editor__tipos button:active { transform: scale(0.95); }
.editor__tipos [aria-pressed='true'] { background: var(--lau-superficie-2); color: var(--lau-tinta); box-shadow: inset 0 0 0 1.5px var(--tono); }
@media (max-width: 379px) { .editor__descartar { display: none; } .editor__adjunto, .editor__encuesta { margin-left: 0; } }
@media (min-width: 768px) {
  .editor { display: grid; place-items: center; padding: 24px; }
  .editor__velo { display: block; position: absolute; inset: 0; background: var(--lau-velo); }
  .editor__panel { position: relative; width: min(1040px, 100%); height: auto; max-height: min(760px, 100%); border-radius: var(--lau-r-3); box-shadow: var(--lau-sombra-3); overflow: hidden; }
  .editor__cabeza { padding: 12px 20px 12px 12px; gap: 8px; }
  .editor__campos { padding: 12px 24px 24px; min-height: 340px; }
  .editor__tipos { justify-content: flex-start; padding: 10px 20px; }
  .editor__tipos button { flex: none; flex-direction: row; gap: 8px; padding: 8px 14px; min-height: 44px; font-size: 0.9375rem; }
}
@media (min-width: 1100px) {
  .editor__cuerpo { display: grid; grid-template-columns: minmax(0, 1fr) 400px; }
  .editor__vista { display: block; padding: 18px 24px 24px; background: var(--lau-papel); border-left: 1px solid var(--lau-linea); }
  .editor__vista h3 { margin-bottom: 12px; font-size: 1rem; color: var(--lau-tinta-2); }
  .editor__vista .lau-hoja { overflow: hidden; }
}
</style>
