<template>
  <div class="mencion">
    <textarea :id="id" ref="campo" class="mencion__campo" :class="inputClass" :value="modelValue" :rows="rows" :placeholder="placeholder" :disabled="disabled" :maxlength="max || undefined"
      :aria-label="etiqueta || undefined" :aria-describedby="descritoPor || undefined" autocomplete="off" aria-autocomplete="list" :aria-controls="abierta ? idLista : undefined" :aria-activedescendant="abierta && amigos.length ? `${idLista}-${activo}` : undefined"
      @input="escribir" @keydown="tecla" @blur="cerrarPronto" @focus="$emit('focus', $event)" />
    <Teleport to="body">
      <div v-if="abierta" :id="idLista" class="mencion__lista" :style="posicion" role="listbox" aria-label="Personas para mencionar">
        <p v-if="cargando" role="status">Buscando…</p>
        <p v-else-if="error">{{ error }}</p>
        <p v-else-if="!amigos.length">Nadie con ese nombre entre quienes se siguen con vos.</p>
        <template v-else>
          <div v-for="(amigo, i) in amigos" :id="`${idLista}-${i}`" :key="amigo.id" role="option" :aria-selected="i === activo" class="mencion__opcion" @mousedown.prevent="elegir(amigo)">
            <Retrato :user="amigo" :lado="36" /><span><strong>{{ amigo.name }}</strong><small>@{{ amigo.username }}</small></span>
          </div>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
/** Texto que crece con el contenido y menciona con @. Es un textarea nativo: foco, teclado y lectores funcionan solos. */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import mentionsService from '@/services/mentionsService'
import Retrato from './lau/Retrato.vue'

const props = defineProps({
  modelValue: { type: String, default: '' }, placeholder: { type: String, default: '' }, disabled: Boolean, rows: { type: Number, default: 1 },
  max: { type: Number, default: 0 }, altoMax: { type: Number, default: 0 }, enviarConEnter: Boolean, id: { type: String, default: undefined },
  etiqueta: { type: String, default: '' }, descritoPor: { type: String, default: '' }, inputClass: { type: [String, Array, Object], default: '' },
})
const emit = defineEmits(['update:modelValue', 'enter', 'focus'])

const campo = ref(null)
const idLista = `menciones-${Math.random().toString(36).slice(2, 8)}`
const abierta = ref(false)
const cargando = ref(false)
const amigos = ref([])
const activo = ref(0)
const error = ref('')
const posicion = ref({})
let turno = 0
let espera = null

function crecer() {
  const el = campo.value
  if (!el) return
  el.style.height = 'auto'
  const alto = props.altoMax ? Math.min(el.scrollHeight, props.altoMax) : el.scrollHeight
  if (alto) el.style.height = `${alto}px`
  el.style.overflowY = props.altoMax && el.scrollHeight > props.altoMax ? 'auto' : 'hidden'
}
watch(() => props.modelValue, () => nextTick(crecer))
let medida = null
onMounted(() => {
  crecer()
  // El ancho también cambia el alto necesario
  if (typeof ResizeObserver !== 'undefined') {
    let ancho = 0
    medida = new ResizeObserver(([e]) => { if (Math.abs(e.contentRect.width - ancho) > 1) { ancho = e.contentRect.width; crecer() } })
    medida.observe(campo.value)
  }
})

const consulta = () => {
  const hasta = campo.value?.selectionStart ?? props.modelValue.length
  return campo.value?.value.slice(0, hasta).match(/(?:^|\s)@([a-zA-Z0-9_]*)$/)
}

function ubicar() {
  const r = campo.value.getBoundingClientRect()
  const arriba = window.innerHeight - r.bottom < 220 && r.top > 220
  posicion.value = { left: `${Math.max(8, r.left)}px`, width: `${Math.min(360, r.width, window.innerWidth - 16)}px`, ...(arriba ? { bottom: `${window.innerHeight - r.top + 6}px` } : { top: `${r.bottom + 6}px` }) }
}

function escribir(e) {
  emit('update:modelValue', e.target.value)
  crecer()
  clearTimeout(espera)
  const m = consulta()
  if (!m) return cerrar()
  const mio = ++turno
  Object.assign(activo, { value: 0 })
  abierta.value = true
  cargando.value = true
  error.value = ''
  ubicar()
  espera = setTimeout(async () => {
    try {
      const lista = await mentionsService.searchFriends(m[1])
      if (mio === turno) amigos.value = lista
    } catch {
      if (mio === turno) error.value = 'No pudimos buscar personas.'
    } finally {
      if (mio === turno) cargando.value = false
    }
  }, 250)
}

function cerrar() {
  turno++
  abierta.value = false
}
const cerrarPronto = () => setTimeout(cerrar, 120)

function elegir(amigo) {
  const el = campo.value
  const hasta = el.selectionStart
  const antes = el.value.slice(0, hasta).replace(/@[a-zA-Z0-9_]*$/, '')
  const texto = `${antes}@${amigo.username} ${el.value.slice(hasta)}`
  emit('update:modelValue', texto)
  cerrar()
  nextTick(() => {
    const fin = antes.length + amigo.username.length + 2
    el.focus()
    el.setSelectionRange(fin, fin)
  })
}

function tecla(e) {
  if (abierta.value && amigos.value.length && !cargando.value) {
    const n = amigos.value.length
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); activo.value = (activo.value + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; return }
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); elegir(amigos.value[activo.value]); return }
  }
  if (e.key === 'Escape' && abierta.value) { e.preventDefault(); e.stopPropagation(); cerrar(); return }
  if (e.key === 'Enter' && !e.isComposing && ((e.ctrlKey || e.metaKey) || (props.enviarConEnter && !e.shiftKey))) { e.preventDefault(); emit('enter') }
}

onBeforeUnmount(() => { clearTimeout(espera); medida?.disconnect() })
defineExpose({ focus: (opciones) => campo.value?.focus(opciones), el: campo })
</script>

<style scoped>
.mencion { position: relative; flex: 1; min-width: 0; }
.mencion__campo { display: block; width: 100%; min-height: 44px; padding: 10px 0; border: 0; background: transparent; color: var(--lau-tinta); font-size: 1rem; line-height: 1.5; resize: none; overflow: hidden; caret-color: var(--lau-accion); }
/* El foco se marca con una línea bajo el campo, igual que un renglón de cuaderno */
.mencion__campo:focus-visible { outline: none; }
.mencion::after { content: ''; position: absolute; inset: auto 0 0; height: 2px; border-radius: 2px; background: var(--lau-accion); opacity: 0; }
.mencion:focus-within::after { opacity: 1; }
.mencion__campo::placeholder { color: var(--lau-tinta-3); opacity: 1; }
.mencion__lista { position: fixed; z-index: 30000; max-height: 260px; overflow-y: auto; padding: 6px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); background: var(--lau-superficie); box-shadow: var(--lau-sombra-2); }
.mencion__lista p { margin: 0; padding: 12px; color: var(--lau-tinta-2); }
.mencion__opcion { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 8px; border-radius: var(--lau-r-1); cursor: pointer; line-height: 1.25; }
.mencion__opcion[aria-selected='true'] { background: var(--lau-accion-suave); }
.mencion__opcion span:last-child { display: grid; min-width: 0; }
.mencion__opcion small { color: var(--lau-tinta-2); font-size: 0.875rem; }
</style>
