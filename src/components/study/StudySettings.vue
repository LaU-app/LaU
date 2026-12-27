<template>
  <HojaEstudio ref="hoja" titulo="Tu ritmo" @cerrar="$emit('close')">
    <form class="ritmo" @submit.prevent="save">
      <div class="ritmo__listos" role="group" aria-label="Ritmos listos">
        <button v-for="r in LISTOS" :key="r.nombre" type="button" :aria-pressed="igual(r)" @click="Object.assign(form, r.valores)"><b>{{ r.nombre }}</b><span>{{ r.valores.focus_minutes }} y {{ r.valores.short_break_minutes }}</span></button>
      </div>
      <div v-for="f in fields" :key="f.key" class="ritmo__campo">
        <label :for="`ritmo-${f.key}`">{{ f.label }}</label>
        <div class="es-pasos">
          <button type="button" :aria-label="`Menos: ${f.label}`" :disabled="form[f.key] <= 1" @click="paso(f, -1)"><ion-icon :icon="remove" aria-hidden="true" /></button>
          <span><input :id="`ritmo-${f.key}`" v-model.number="form[f.key]" type="number" inputmode="numeric" required min="1" :max="f.max" step="1" /><small aria-hidden="true">{{ f.unidad }}</small></span>
          <button type="button" :aria-label="`Más: ${f.label}`" :disabled="form[f.key] >= f.max" @click="paso(f, 1)"><ion-icon :icon="add" aria-hidden="true" /></button>
        </div>
      </div>
      <div class="ritmo__avisos">
        <label class="es-llave"><span><b>Timbre al terminar</b><small>Una campanita cuando cambia la fase</small></span><input type="checkbox" role="switch" :checked="suena" @change="cambiarTimbre" /><i aria-hidden="true" /></label>
        <button v-if="permiso !== 'granted' && permiso !== 'sin-soporte'" type="button" class="lau-boton lau-boton--borde" :disabled="busy" @click="avisar"><ion-icon :icon="notificationsOutline" aria-hidden="true" />Avisarme aunque esté en otra cosa</button>
        <p v-else-if="permiso === 'granted'" class="ritmo__si"><ion-icon :icon="checkmarkCircle" aria-hidden="true" />Te avisamos aunque estés en otra cosa.</p>
        <p v-if="notice" role="status">{{ notice }}</p>
      </div>
      <p v-if="validation || error" class="ritmo__error" role="alert">{{ validation || error }}</p>
      <button class="lau-boton lau-boton--primario lau-boton--ancho" :disabled="busy || !ready" type="submit">{{ busy ? 'Guardando…' : 'Guardar mi ritmo' }}</button>
      <p v-if="study.focusActive.value" class="es-suave">El bloque que está corriendo conserva su duración.</p>
    </form>
  </HojaEstudio>
</template>
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { Capacitor } from '@capacitor/core'
import { add, checkmarkCircle, notificationsOutline, remove } from 'ionicons/icons'
import { permisoAvisos } from '@/utils/estudio/alarma'
import { elegirTimbre, timbre, timbreActivo } from '@/utils/estudio/audio'
import { study } from '@/utils/useStudy'
import HojaEstudio from './HojaEstudio.vue'

defineEmits(['close'])
const { busy, ready, notice, error, preferences: p } = study
const hoja = ref<InstanceType<typeof HojaEstudio> | null>(null)
const form = reactive({ focus_minutes: p.focus_minutes, short_break_minutes: p.short_break_minutes, long_break_minutes: p.long_break_minutes, cycles_before_long_break: p.cycles_before_long_break })
type Campo = { key: keyof typeof form; label: string; unidad: string; max: number; salto: number }
const fields: Campo[] = [
  { key: 'focus_minutes', label: 'Enfoque', unidad: 'minutos', max: 120, salto: 5 },
  { key: 'short_break_minutes', label: 'Descanso corto', unidad: 'minutos', max: 30, salto: 1 },
  { key: 'long_break_minutes', label: 'Descanso largo', unidad: 'minutos', max: 60, salto: 5 },
  { key: 'cycles_before_long_break', label: 'Bloques antes del largo', unidad: 'bloques', max: 12, salto: 1 },
]
const LISTOS = [
  { nombre: 'Suave', valores: { focus_minutes: 15, short_break_minutes: 5, long_break_minutes: 15, cycles_before_long_break: 4 } },
  { nombre: 'Clásico', valores: { focus_minutes: 25, short_break_minutes: 5, long_break_minutes: 15, cycles_before_long_break: 4 } },
  { nombre: 'Profundo', valores: { focus_minutes: 50, short_break_minutes: 10, long_break_minutes: 25, cycles_before_long_break: 3 } },
]
const igual = (r: (typeof LISTOS)[number]) => fields.every((f) => form[f.key] === r.valores[f.key])
const paso = (f: Campo, n: number) => { form[f.key] = Math.max(1, Math.min(f.max, n > 0 ? Math.floor(form[f.key] / f.salto) * f.salto + f.salto : Math.ceil(form[f.key] / f.salto) * f.salto - f.salto)) }
const suena = ref(timbreActivo()), permiso = ref(Capacitor.isNativePlatform() ? 'default' : permisoAvisos())
function cambiarTimbre(e: Event) {
  suena.value = (e.target as HTMLInputElement).checked
  elegirTimbre(suena.value)
  if (suena.value) timbre('focus')
}
async function avisar() {
  await study.enableNotifications()
  if (!Capacitor.isNativePlatform()) permiso.value = permisoAvisos()
}
const validation = ref('')
async function save() {
  if (fields.some((f) => !Number.isInteger(form[f.key]) || form[f.key] < 1 || form[f.key] > f.max)) { validation.value = 'Revisá los números: alguno se sale del límite.'; return }
  validation.value = ''
  if (await study.savePreferences({ ...form })) hoja.value?.cerrar()
}
</script>
<style scoped>
.ritmo { display: grid; gap: 14px; }
.ritmo__listos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.ritmo__listos button { display: grid; gap: 2px; min-height: 68px; place-content: center; border: 0; border-radius: 18px; background: var(--lau-superficie-2); transition: transform 160ms var(--lau-curva), background-color 180ms ease; }
.ritmo__listos button:active { transform: scale(0.95); }
.ritmo__listos button[aria-pressed='true'] { background: var(--lau-tinta); color: var(--lau-superficie); }
.ritmo__listos b { font-family: var(--lau-titular); font-size: 1.0625rem; }
.ritmo__listos span { font-size: 0.9375rem; }
.ritmo__campo { display: grid; grid-template-columns: minmax(0, 1fr) 208px; align-items: center; gap: 8px; }
.ritmo__campo > label { font-weight: 650; line-height: 1.25; }
.ritmo__campo .es-pasos { grid-template-columns: 48px minmax(0, 1fr) 48px; gap: 4px; }
.ritmo__campo .es-pasos button { width: 48px; height: 48px; }
.ritmo__campo .es-pasos span { display: grid; justify-items: center; }
.ritmo__campo input { width: 100%; height: 34px; padding: 0; border: 0; border-radius: 8px; background: none; font: 800 1.5rem var(--lau-titular); text-align: center; appearance: textfield; }
.ritmo__campo input::-webkit-inner-spin-button { display: none; }
.ritmo__campo small { font-size: 0.875rem; color: var(--lau-tinta-2); line-height: 1; }
.ritmo__avisos { display: grid; gap: 10px; padding: 12px 0 4px; border-top: 1px solid var(--lau-linea); }
.ritmo__si { display: flex; align-items: center; gap: 8px; color: var(--es-verde); font-weight: 650; }
.ritmo__si ion-icon { font-size: 1.375rem; }
.ritmo__error { color: var(--lau-peligro); }
@media (max-width: 359px) { .ritmo__campo { grid-template-columns: minmax(0, 1fr) 176px; } }
</style>
<style>
</style>
