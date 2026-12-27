<template><Transition name="festejo"><div v-if="visible" class="festejo" role="status">{{ text }}</div></Transition></template>
<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { lluvia } from '@/utils/estudio/fiesta'
const props = withDefaults(defineProps<{ value: number; text?: string }>(), { text: '¡Un bloque más! Bien hecho.' })
const visible = ref(false)
let timeout: ReturnType<typeof setTimeout> | undefined
watch(() => props.value, (value, old) => { if (value > old) { visible.value = Boolean(props.text); lluvia({ stickers: ['birrete', 'estrella', 'foco', 'cohete', 'rayo', 'libreta'], cantidad: 30 }); clearTimeout(timeout); timeout = setTimeout(() => { visible.value = false }, 3000) } })
onBeforeUnmount(() => clearTimeout(timeout))
</script>
<style scoped>
.festejo { position: fixed; z-index: 950; left: 50%; bottom: calc(var(--lau-nav-space, 76px) + 20px); translate: -50% 0; width: max-content; max-width: calc(100vw - 32px); padding: 12px 22px; border-radius: 999px; background: var(--es-amarillo, #ffd23f); color: #241a00; font-weight: 700; box-shadow: var(--lau-sombra-3); }
.festejo-enter-active { transition: transform 520ms var(--lau-asiento), opacity 180ms ease; }
.festejo-leave-active { transition: transform 220ms ease, opacity 220ms ease; }
.festejo-enter-from, .festejo-leave-to { transform: translateY(40px) scale(0.8); opacity: 0; }
</style>
