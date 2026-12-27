<template>
  <!-- Fila de Ajustes: enlace, acción o interruptor, con el mismo dibujo y 56 px de alto como mínimo -->
  <component :is="tipo" class="fila" v-bind="atributos">
    <span class="fila__icono" aria-hidden="true"><ion-icon :icon="icono" /></span>
    <span class="fila__texto">{{ titulo }}<small v-if="nota">{{ nota }}</small></span>
    <input v-if="esInterruptor" type="checkbox" role="switch" :checked="activo" :disabled="ocupado" @change="$emit('cambiar', $event)" />
    <ion-icon v-else class="fila__flecha" :icon="externo ? openOutline : chevronForward" aria-hidden="true" />
  </component>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { chevronForward, openOutline } from 'ionicons/icons'

const props = defineProps({
  icono: { type: String, required: true }, titulo: { type: String, required: true }, nota: { type: String, default: '' },
  to: { type: [String, Object], default: null }, href: { type: String, default: '' }, externo: Boolean,
  activo: { type: Boolean, default: null }, ocupado: Boolean,
})
defineEmits(['cambiar'])
const esInterruptor = computed(() => props.activo !== null)
const tipo = computed(() => (esInterruptor.value ? 'label' : props.to ? RouterLink : props.href ? 'a' : 'button'))
const atributos = computed(() => (esInterruptor.value ? {} : props.to ? { to: props.to } : props.href ? { href: props.href, ...(props.externo ? { target: '_blank', rel: 'noopener' } : {}) } : { type: 'button' }))
</script>

<style scoped>
.fila { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 60px; padding: 9px 16px; border: 0; background: none; color: var(--lau-tinta); font-weight: 600; text-align: left; text-decoration: none; line-height: 1.35; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.fila + .fila { border-top: 1px solid var(--lau-linea); }
.fila__icono { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 11px; background: var(--lau-accion-suave); color: var(--lau-accion); font-size: 1.25rem; transition: transform var(--lau-t-toque) var(--lau-curva); }
.fila:active .fila__icono { transform: scale(0.9); }
.fila__texto { flex: 1; min-width: 0; overflow-wrap: anywhere; }
small { display: block; font-size: 0.9375rem; font-weight: 400; color: var(--lau-tinta-2); }
.fila__flecha { flex: none; font-size: 1.125rem; color: var(--lau-tinta-3); }
input { appearance: none; position: relative; flex: none; width: 52px; height: 32px; margin: 0; border-radius: 16px; background: var(--lau-linea-fuerte); cursor: pointer; transition: background-color var(--lau-t-toque) ease; }
input::after { content: ''; position: absolute; left: 4px; top: 4px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(20, 8, 38, 0.3); transition: transform var(--lau-t-cambio) var(--lau-asiento); }
input:checked { background: var(--lau-marca); }
input:checked::after { transform: translateX(20px); }
input:disabled { opacity: 0.55; cursor: progress; }
@media (hover: hover) { .fila:is(a, button):hover { background: var(--lau-superficie-2); } }
</style>
