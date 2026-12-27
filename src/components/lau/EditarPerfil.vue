<template>
  <DialogoLau ref="dialogo" titulo="Editar perfil" @cerrar="$emit('cerrar')">
    <template #accion><button type="button" class="lau-boton lau-boton--primario" :disabled="guardando" @click="guardar">{{ guardando ? 'Guardando…' : 'Guardar' }}</button></template>
    <form class="editar" @submit.prevent="guardar">
      <p v-if="error" class="lau-error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true" />{{ error }}</p>
      <label class="lau-campo"><span class="lau-campo__rotulo">Nombre</span><input v-model="f.name" class="lau-entrada" type="text" autocomplete="name" maxlength="255" required /></label>
      <label class="lau-campo"><span class="lau-campo__rotulo">Usuario</span><input v-model="f.username" class="lau-entrada" type="text" autocomplete="username" autocapitalize="none" maxlength="15" required /></label>
      <label class="lau-campo"><span class="lau-campo__rotulo">Sobre vos</span><textarea v-model="f.bio" class="lau-entrada" rows="2" maxlength="160" placeholder="En qué andás o en qué podés ayudar" aria-describedby="bio-limite" /><span id="bio-limite" class="lau-ayuda">{{ (f.bio || '').length }} de 160</span></label>

      <fieldset id="editar-intereses"><legend>Intereses</legend><p class="lau-ayuda">Hasta 8 materias o temas. Ayudan a ordenar «Para vos» y se ven en tu perfil.</p>
        <ul v-if="f.intereses.length" class="editar__chips"><li v-for="(i, n) in f.intereses" :key="i"><button type="button" class="lau-chip" aria-pressed="true" :aria-label="`Quitar ${i}`" @click="f.intereses.splice(n, 1)">{{ i }}<ion-icon :icon="close" aria-hidden="true" /></button></li></ul>
        <div class="editar__agregar"><input ref="nuevoInteres" v-model="interes" class="lau-entrada" type="text" maxlength="80" aria-label="Agregar interés" placeholder="Ej. Cálculo I" :disabled="f.intereses.length >= 8" @keydown.enter.prevent="agregar(interes)" /><button type="button" class="lau-boton" :disabled="!interes.trim() || f.intereses.length >= 8" @click="agregar(interes)">Agregar</button></div>
        <ul v-if="sugeridos.length" class="editar__chips" aria-label="Materias del foro"><li v-for="s in sugeridos" :key="s"><button type="button" class="lau-chip" @click="agregar(s)"><ion-icon :icon="add" aria-hidden="true" />{{ s }}</button></li></ul>
      </fieldset>

      <fieldset><legend>Estudios</legend>
        <label class="lau-campo"><span class="lau-campo__rotulo">Universidad</span><select v-model="f.universidad_id" class="lau-entrada" @change="f.carrera_id = null"><option :value="null">Sin indicar</option><option v-for="u in universidades" :key="u.id" :value="u.id">{{ u.nombre }}</option></select></label>
        <label class="lau-campo"><span class="lau-campo__rotulo">Carrera</span><select v-model="f.carrera_id" class="lau-entrada"><option :value="null">Sin indicar</option><option v-for="c in carreras" :key="c.id" :value="c.id">{{ c.nombre }}</option></select></label>
        <label class="editar__interruptor"><input v-model="f.muestraUniversidad" type="checkbox" />Mostrar mi universidad a otras personas</label>
        <label class="editar__interruptor"><input v-model="f.muestraCarrera" type="checkbox" />Mostrar mi carrera a otras personas</label>
      </fieldset>
    </form>
  </DialogoLau>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { add, alertCircleOutline, close } from 'ionicons/icons'
import DialogoLau from './DialogoLau.vue'
import foro, { comoError } from '@/services/foroService'
import { AuthService } from '@/services/auth'
import { UniversidadService } from '@/services/universidad'
import { avisar } from '@/utils/useAvisos'
import { useFeed } from '@/utils/useFeed'

const props = defineProps({ persona: { type: Object, required: true }, seccion: { type: String, default: 'datos' } })
const emit = defineEmits(['cerrar', 'guardado'])
const p = props.persona
const f = reactive({ name: p.name, username: p.username, bio: p.bio ?? '', intereses: [...p.intereses], universidad_id: p.universidad?.id ?? null, carrera_id: p.carrera?.id ?? null, muestraUniversidad: !p.oculta_universidad, muestraCarrera: !p.oculta_carrera })
const dialogo = ref(null)
const nuevoInteres = ref(null)
const interes = ref('')
const guardando = ref(false)
const error = ref('')
const universidades = ref([])
const carreras = ref([])
const { estado: feed, cargarContexto } = useFeed()
const igual = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0
const sugeridos = computed(() => (f.intereses.length >= 8 ? [] : (feed.contexto?.materias ?? []).map((m) => m.nombre).filter((m) => !f.intereses.some((i) => igual(i, m))).slice(0, 8)))

function agregar(texto) {
  const limpio = texto.trim()
  if (limpio.length >= 2 && f.intereses.length < 8 && !f.intereses.some((i) => igual(i, limpio))) f.intereses.push(limpio)
  interes.value = ''
}
async function cargarCarreras() {
  const r = f.universidad_id ? await UniversidadService.getCarreras(f.universidad_id) : await UniversidadService.getAllCarreras()
  carreras.value = r.data ?? r
}
watch(() => f.universidad_id, () => cargarCarreras().catch(() => {}))
onMounted(async () => {
  cargarContexto()
  UniversidadService.getUniversidades().then((r) => (universidades.value = r.data ?? r)).catch(() => {})
  cargarCarreras().catch(() => {})
  if (props.seccion === 'intereses') {
    await nextTick()
    setTimeout(() => { document.getElementById('editar-intereses')?.scrollIntoView({ block: 'start' }); nuevoInteres.value?.focus() }, 350)
  }
})

async function guardar() {
  if (guardando.value) return
  error.value = ''
  if (!f.name.trim() || !/^[a-zA-Z0-9_.]{1,15}$/.test(f.username)) {
    error.value = f.name.trim() ? 'El usuario admite hasta 15 letras, números, puntos o guiones bajos.' : 'Escribí tu nombre.'
    return
  }
  guardando.value = true
  try {
    const cambioCuenta = f.name !== p.name || f.username !== p.username || f.universidad_id !== (p.universidad?.id ?? null) || f.carrera_id !== (p.carrera?.id ?? null)
    if (cambioCuenta) await AuthService.updateProfile({ id: p.id, email: p.email, name: f.name.trim(), username: f.username, universidad_id: f.universidad_id, carrera_id: f.carrera_id })
    emit('guardado', await foro.editarPerfil({ bio: f.bio.trim() || null, intereses: f.intereses, oculta_universidad: !f.muestraUniversidad, oculta_carrera: !f.muestraCarrera }))
    dialogo.value.cerrar()
    avisar('Perfil actualizado')
  } catch (e) {
    error.value = comoError(e, 'No pudimos guardar los cambios.').message
    document.querySelector('.editar')?.scrollIntoView({ block: 'start' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.editar { display: grid; gap: 18px; }
.editar .lau-error { margin: 0; padding: 12px; border-radius: var(--lau-r-1); background: var(--lau-peligro-suave); }
fieldset { display: grid; gap: 12px; min-width: 0; margin: 6px 0 0; padding: 18px 0 0; border: 0; border-top: 1px solid var(--lau-linea); }
legend { float: left; width: 100%; padding: 0; font-family: var(--lau-titular); font-size: 1.125rem; font-weight: 650; }
legend + .lau-ayuda { margin: -6px 0 0; clear: both; }
.editar__chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.editar__agregar { display: flex; gap: 8px; }
.editar__interruptor { display: flex; align-items: center; gap: 12px; min-height: 44px; cursor: pointer; }
.editar__interruptor input { width: 22px; height: 22px; flex: none; accent-color: var(--lau-accion); }
</style>
