<template><svg class="pieza-mercado" :viewBox="CAJA_STICKER" aria-hidden="true" v-html="pintarPieza(id)" /></template>

<script setup lang="ts">
import { CAJA_STICKER, pintarPieza } from '@/utils/mercado/piezas'

defineProps<{ id: string }>()
</script>

<style scoped>
.pieza-mercado { display: block; width: 100%; overflow: visible; filter: drop-shadow(0 4px 4px rgba(11, 6, 28, 0.24)); }
</style>
