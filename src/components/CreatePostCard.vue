<template>
  <section ref="caja" class="crear" aria-label="Crear publicación" data-caja-crear>
    <div class="crear__fila">
      <Retrato :user="sesion.user" :lado="40" />
      <MentionInput ref="campo" v-model="borrador.texto" placeholder="¿Qué estás pensando?" etiqueta="¿Qué estás pensando?" :max="LIMITES.texto" :alto-max="168" :disabled="publicando" @enter="publicar" />
    </div>
    <p v-if="borrador.tipo !== 'texto' && tieneAdjunto" class="crear__borrador">Tenés un borrador con {{ nombreAdjunto }}. <button type="button" class="crear__enlace" @click="abrir(borrador.tipo)">Seguir</button></p>
    <div class="crear__opciones">
      <button v-for="t in TIPOS_HILO" :key="t.id" type="button" class="crear__tipo" :style="{ '--tono': `var(--lau-${t.tono})` }" @click="abrir(t.id)"><IconoTipo :tipo="t.id" />{{ t.texto }}</button>
    </div>
    <div v-if="puedePublicar" class="crear__enviar">
      <button type="button" class="lau-boton lau-boton--texto" @click="abrir('texto')">Más opciones</button>
      <button type="button" class="lau-boton lau-boton--primario" :disabled="publicando" @click="publicar">{{ publicando ? 'Publicando…' : 'Publicar' }}</button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import MentionInput from './MentionInput.vue'
import IconoTipo, { TIPOS_HILO } from './lau/IconoTipo.vue'
import Retrato from './lau/Retrato.vue'
import { LIMITES, useBorrador } from '@/utils/useBorrador'
import { useEditor } from '@/utils/useEditor'
import { usePublicar } from '@/utils/usePublicar'
import { avisar } from '@/utils/useAvisos'
import { useSesion } from '@/utils/useSesion'

const emit = defineEmits(['post-created'])
const sesion = useSesion()
const { borrador } = useBorrador()
const { abrirEditor } = useEditor()
const { enviar, publicando } = usePublicar()
const caja = ref(null)
const campo = ref(null)
const tieneAdjunto = computed(() => Boolean(borrador.foto || borrador.archivo || borrador.cancion || borrador.opciones.some((o) => o.trim())))
const nombreAdjunto = computed(() => ({ foto: 'una foto', musica: 'una canción', archivo: 'un archivo', encuesta: 'una encuesta' })[borrador.tipo])
const puedePublicar = computed(() => borrador.texto.trim() && !tieneAdjunto.value)

function abrir(tipo) {
  const el = campo.value?.el
  abrirEditor(tipo, { desde: caja.value, cursor: el && document.activeElement === el ? el.selectionStart : null })
}

async function publicar() {
  if (!puedePublicar.value) return
  borrador.tipo = 'texto'
  const { ok, hilo, error } = await enviar()
  if (ok) {
    avisar('Publicado')
    emit('post-created', hilo)
    campo.value?.focus({ preventScroll: true })
  } else if (error) avisar(error.message, { error: true })
}
</script>

<style scoped>
.crear { padding: 10px 16px 6px; background: var(--lau-superficie); }
.crear__fila { display: flex; align-items: flex-start; gap: 12px; }
.crear__fila > :first-child { margin-top: 2px; }
.crear__opciones { display: flex; justify-content: space-between; margin: 0 -8px; }
.crear__tipo { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 8px; border: 0; border-radius: var(--lau-r-1); background: none; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.875rem; cursor: pointer; touch-action: manipulation; }
.crear__tipo .icono-tipo { transition: transform var(--lau-t-toque) var(--lau-curva); }
.crear__tipo:active .icono-tipo { transform: scale(0.84) rotate(-6deg); }
.crear__enviar { display: flex; justify-content: flex-end; gap: 4px; padding: 6px 0; border-top: 1px solid var(--lau-linea); }
.crear__borrador { margin: 0 0 4px 52px; color: var(--lau-tinta-2); font-size: 0.9375rem; }
.crear__enlace { min-height: 32px; padding: 0 4px; border: 0; background: none; color: var(--lau-accion); font-weight: 650; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 379px) { .crear__tipo { gap: 4px; padding: 0 4px; font-size: 0.8125rem; } .crear__tipo .icono-tipo { width: 1.2rem; height: 1.2rem; } }
@media (min-width: 400px) { .crear__tipo { font-size: 0.9375rem; } }
@media (min-width: 768px) { .crear { padding: 14px 24px 8px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); } .crear__opciones { justify-content: flex-start; gap: 8px; margin-left: 44px; } .crear__tipo { padding: 0 12px; } }
@media (hover: hover) { .crear__tipo:hover .icono-tipo { transform: translateY(-2px); } .crear__tipo:hover { background: var(--lau-superficie-2); color: var(--lau-tinta); } }
</style>
