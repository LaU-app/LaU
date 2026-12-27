<template>
  <button type="button" class="invitacion" @click="$emit('abrir')">
    <span><strong>¿Tenés un negocio?</strong><small>Abrí tu puesto en LaU</small></span>
    <PiezaMercado id="puesto" />
  </button>
</template>

<script setup lang="ts">
import PiezaMercado from './PiezaMercado.vue'

defineEmits<{ (e: 'abrir'): void }>()
</script>

<style scoped>
.invitacion { position: relative; display: flex; align-items: center; width: 100%; min-height: 92px; margin-top: 18px; padding: 16px 118px 16px 20px; border: 0; border-radius: 26px; background: #0054e9; color: #fff; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.invitacion span { display: grid; gap: 4px; }
.invitacion strong { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.375rem; line-height: 1.08; }
.invitacion small { font-size: 0.9375rem; line-height: 1.3; }
/* Más alto que la placa: el techo del puesto se sale por arriba */
.invitacion .pieza-mercado { position: absolute; right: 8px; bottom: -4px; width: 112px; rotate: 5deg; transition: rotate 420ms var(--lau-asiento), scale 420ms var(--lau-asiento); }
@media (hover: hover) { .invitacion:hover .pieza-mercado { rotate: -4deg; scale: 1.08; } }
</style>
