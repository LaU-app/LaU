<template>
  <DialogoLau ref="dialogo" titulo="Tu foto" @cerrar="$emit('cerrar')">
    <template #accion><button type="button" class="lau-boton lau-boton--primario" :disabled="Boolean(ocupado) || !cambio" @click="guardar">{{ ocupado === 'guardando' ? (avance ? `${avance} %` : 'Guardando…') : 'Guardar' }}</button></template>
    <div class="foto">
      <div class="foto__modos" role="group" aria-label="Qué mostrar"><button v-for="m in modos" :key="m.id" type="button" class="lau-chip" :aria-pressed="modo === m.id" @click="modo = m.id">{{ m.texto }}</button></div>
      <div class="foto__vista"><div class="foto__tapa" /><div ref="grande" class="foto__retrato"><RetratoFicha amplio :persona="vistaPersona" :src="modo === 'foto' ? vista : null" :retrato="e" /></div><p class="foto__etiqueta" aria-hidden="true">{{ persona.name }}</p>
        <p class="foto__asi" aria-hidden="true"><Retrato v-if="!vista || modo === 'avatar'" :user="vistaPersona" :lado="40" /><span v-else class="foto__mini" :class="{ 'es-recorte': e.modo === 'recorte' }"><img :src="vista" alt="" :style="miniatura" /></span>Así se ve en el foro</p></div>
      <p v-if="error" class="lau-error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>
      <p v-else-if="ocupado === 'recortando'" class="foto__estado" role="status">Recortando en tu dispositivo. La primera vez descarga unos 4 MB.</p>
      <EditorAvatar v-if="modo === 'avatar'" v-model:avatar="avatar" v-model:rasgos="rasgos" />
      <div v-else class="foto__botones">
        <button type="button" class="lau-boton" :disabled="Boolean(ocupado)" @click="elegir"><ion-icon :icon="imageOutline" aria-hidden="true" />{{ vista ? 'Cambiar foto' : 'Elegir foto' }}</button>
        <button v-if="vista && e.modo === 'marco' && puedeRecortar()" type="button" class="lau-boton" :disabled="Boolean(ocupado)" @click="recortar"><ion-icon :icon="cutOutline" aria-hidden="true" />Quitar fondo</button>
        <button v-if="!vista && persona.tiene_original" type="button" class="lau-boton" :disabled="Boolean(ocupado)" @click="deshacer"><ion-icon :icon="arrowUndoOutline" aria-hidden="true" />Volver a mi foto anterior</button>
        <button v-if="vista && e.modo === 'recorte' && (original || persona.tiene_original)" type="button" class="lau-boton" :disabled="Boolean(ocupado)" @click="deshacer"><ion-icon :icon="arrowUndoOutline" aria-hidden="true" />Deshacer recorte</button>
      </div>
      <fieldset v-if="vista && modo === 'foto'" class="foto__ajustes"><legend>Encuadre</legend>
        <label v-for="c in controles" :key="c.id"><span>{{ c.texto }}</span><input v-model.number="e[c.id]" type="range" :min="c.min" :max="c.max" :step="c.paso" :aria-valuetext="c.decir(e[c.id])" /></label>
        <button type="button" class="lau-boton lau-boton--texto" @click="Object.assign(e, { x: 0, y: 0, escala: 1 })">Centrar</button>
      </fieldset>
      <p class="lau-ayuda">{{ modo === 'avatar' ? (tieneFoto ? 'Tu foto deja de mostrarse. La original queda guardada, solo para vos, por si querés volver.' : 'Podés cambiarlo cuando quieras.') : 'El recorte se hace en tu dispositivo. Guardamos la foto original para que podás deshacerlo.' }}</p>
    </div>
  </DialogoLau>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline, arrowUndoOutline, cutOutline, imageOutline } from 'ionicons/icons'
import DialogoLau from './DialogoLau.vue'
import EditorAvatar from './EditorAvatar.vue'
import Retrato from './Retrato.vue'
import RetratoFicha from './RetratoFicha.vue'
import foro from '@/services/foroService'
import { fotoDe, numeroAvatar, rasgosDe } from '@/utils/usuario'
import { estiloMiniatura } from '@/utils/encuadre'
import { elegirFoto, reducirFoto, tieneAlfa } from '@/utils/fotos'
import { puedeRecortar, quitarFondo } from '@/utils/recorteFondo'
import { saltar } from '@/utils/movimiento'
import { avisar } from '@/utils/useAvisos'

const props = defineProps({ persona: { type: Object, required: true } })
const emit = defineEmits(['cerrar', 'guardado'])
const tieneFoto = Boolean(fotoDe(props.persona))
const inicial = { modo: 'marco', x: 0, y: 0, escala: 1, ...(tieneFoto ? props.persona.retrato : {}) }
const e = reactive({ ...inicial })
const original = ref(null) // archivo nuevo, si eligió uno
const recorte = ref(null)
const vista = ref(fotoDe(props.persona))
/* Foto o retrato 2D. La foto manda: el avatar solo se muestra si la persona lo elige aquí o no tiene foto. */
const modos = [{ id: 'foto', texto: 'Tu foto' }, { id: 'avatar', texto: 'Un avatar' }]
const modo = ref(tieneFoto ? 'foto' : 'avatar')
const avatarInicial = numeroAvatar(props.persona)
const avatar = ref(avatarInicial)
const rasgos = ref({ ...rasgosDe(props.persona) })
const rasgosIniciales = JSON.stringify(rasgos.value)
const grande = ref(null)
// Cada cambio se nota en el dibujo grande: se aplasta y rebota
watch(rasgos, () => saltar(grande.value, { transform: 'scale(1.09, 0.9)', opacity: 1 }), { deep: true })
// Sin id: con él, las miniaturas mostrarían lo ya guardado en la sesión y no lo que se está eligiendo
const vistaPersona = computed(() => ({ name: props.persona.name, retrato: { avatar: avatar.value, rasgos: rasgos.value } }))
const proporcion = ref(1)
watch(vista, (src) => {
  if (!src) return
  const img = new Image()
  img.onload = () => (proporcion.value = img.naturalWidth / img.naturalHeight || 1)
  img.src = src
}, { immediate: true })
const miniatura = computed(() => estiloMiniatura(e, proporcion.value))
const ocupado = ref('')
const avance = ref(null)
const error = ref('')
const dialogo = ref(null)
const cambio = computed(() => modo.value === 'avatar' ? tieneFoto || avatar.value !== avatarInicial || JSON.stringify(rasgos.value) !== rasgosIniciales || !Number.isInteger(props.persona.retrato?.avatar) : vista.value && (original.value || recorte.value || ['modo', 'x', 'y', 'escala'].some((k) => e[k] !== inicial[k])))
const controles = [
  { id: 'escala', texto: 'Tamaño', min: 0.6, max: 2.5, paso: 0.05, decir: (v) => `${Math.round(v * 100)} por ciento` },
  { id: 'x', texto: 'Horizontal', min: -60, max: 60, paso: 1, decir: (v) => (v ? `${Math.abs(v)} a la ${v > 0 ? 'derecha' : 'izquierda'}` : 'centrado') },
  { id: 'y', texto: 'Vertical', min: -60, max: 60, paso: 1, decir: (v) => (v ? `${Math.abs(v)} hacia ${v > 0 ? 'abajo' : 'arriba'}` : 'centrado') },
]
const urls = []
const mostrar = (archivo) => {
  vista.value = URL.createObjectURL(archivo)
  urls.push(vista.value)
}
onBeforeUnmount(() => urls.forEach((u) => URL.revokeObjectURL(u)))

async function elegir() {
  error.value = ''
  try {
    const elegida = await elegirFoto()
    if (!elegida) return
    const archivo = await reducirFoto(elegida)
    original.value = archivo
    const alfa = await tieneAlfa(archivo)
    recorte.value = alfa ? archivo : null
    Object.assign(e, { modo: alfa ? 'recorte' : 'marco', x: 0, y: 0, escala: 1 })
    mostrar(archivo)
  } catch (err) {
    error.value = err.message
  }
}

async function recortar() {
  error.value = ''
  ocupado.value = 'recortando'
  try {
    const fuente = original.value ?? await fetch(vista.value).then((r) => r.blob())
    recorte.value = await quitarFondo(fuente)
    Object.assign(e, { modo: 'recorte', x: 0, y: 0, escala: 1 })
    mostrar(recorte.value)
  } catch (err) {
    // La foto en marco sigue siendo válida
    error.value = /^(No |Este )/.test(err.message) ? err.message : 'No pudimos quitar el fondo. Tu foto queda en marco.'
  } finally {
    ocupado.value = ''
  }
}

async function deshacer() {
  error.value = ''
  if (original.value) {
    recorte.value = null
    Object.assign(e, { modo: 'marco', x: 0, y: 0, escala: 1 })
    mostrar(original.value)
    return
  }
  ocupado.value = 'deshaciendo'
  try {
    emit('guardado', await foro.deshacerRetrato())
    dialogo.value.cerrar()
    avisar('Volvió tu foto original')
  } catch (err) {
    error.value = err.message
  } finally {
    ocupado.value = ''
  }
}

async function guardar() {
  error.value = ''
  ocupado.value = 'guardando'
  if (modo.value === 'avatar') {
    try {
      emit('guardado', await foro.elegirAvatar(avatar.value, rasgos.value))
      dialogo.value.cerrar()
      avisar('Avatar actualizado')
    } catch (err) {
      error.value = err.message
    } finally {
      ocupado.value = ''
    }
    return
  }
  const f = new FormData()
  if (original.value) f.append('original', original.value, original.value.name || 'foto.jpg')
  if (recorte.value) f.append('recorte', recorte.value, 'recorte.png')
  for (const k of ['modo', 'x', 'y', 'escala']) f.append(k, e[k])
  try {
    emit('guardado', await foro.subirRetrato(f, (n) => (avance.value = n)))
    dialogo.value.cerrar()
    avisar('Foto actualizada')
  } catch (err) {
    error.value = err.message
  } finally {
    ocupado.value = ''
    avance.value = null
  }
}
</script>

<style scoped>
.foto { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; justify-items: center; }
.foto__vista { position: relative; display: grid; justify-items: center; width: 100%; max-width: 340px; padding-top: 40px; }
.foto__tapa { position: absolute; inset: 40px 0 78px; border-radius: var(--lau-r-3); background: var(--lau-tapa); }
.foto__retrato { position: relative; width: 190px; margin-top: -34px; transform-origin: 50% 100%; }
.foto__etiqueta { position: relative; max-width: 90%; margin: -20px 0 0; padding: 6px 16px; background: var(--lau-etiqueta); color: var(--lau-etiqueta-tinta); font-family: var(--lau-titular); font-weight: 650; font-size: 1.25rem; text-align: center; line-height: 1.15; rotate: -1.6deg; box-shadow: 0 2px 3px rgba(11, 18, 36, 0.18); }
.foto__modos { display: flex; gap: 8px; }
.foto__asi { display: flex; align-items: center; gap: 10px; margin: 16px 0 0; min-height: 40px; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.foto__mini { position: relative; width: 40px; height: 40px; border-radius: 32%; overflow: hidden; background: var(--lau-superficie-2); }
.foto__mini.es-recorte { background: var(--lau-retrato-fondo); }
.foto__mini img { position: absolute; max-width: none; }
.foto__botones { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.foto__estado { margin: 0; color: var(--lau-tinta-2); text-align: center; }
.foto__ajustes { width: 100%; max-width: 420px; margin: 0; padding: 0; border: 0; display: grid; gap: 2px; }
.foto__ajustes legend { padding: 0; font-family: var(--lau-titular); font-weight: 650; font-size: 1.0625rem; }
.foto__ajustes label { display: grid; grid-template-columns: 96px 1fr; align-items: center; min-height: 44px; }
.foto__ajustes input { width: 100%; height: 28px; accent-color: var(--lau-accion); }
.foto__ajustes button { justify-self: end; }
.foto > .lau-ayuda { text-align: center; max-width: 44ch; }
</style>
