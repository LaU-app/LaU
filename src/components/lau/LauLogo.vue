<template>
  <!-- Logo original de LaU: morado sobre claro y oscuro, blanco sobre morado o foto -->
  <img class="lau-logo" :src="blanco ? '/LaU1.png' : '/LaU.png'" :alt="etiqueta" :width="alto" :height="alto" :style="{ height: `${alto}px` }" decoding="async" />
</template>

<script setup>
defineProps({ alto: { type: Number, default: 32 }, etiqueta: { type: String, default: 'LaU' }, blanco: Boolean })
</script>

<style scoped>
.lau-logo { display: block; width: auto; object-fit: contain; }
</style>
