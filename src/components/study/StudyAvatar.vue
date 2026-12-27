<template><Retrato class="study-avatar" :user="persona" :lado="lado ?? 40" /></template>
<script setup lang="ts">
import { computed } from 'vue'
import Retrato from '@/components/lau/Retrato.vue'
/** Estudio y tienda usan la misma miniatura que el foro. user trae el encuadre; src y name son para datos sin persona. */
const props = defineProps<{ user?: object | null; src?: string | null; name?: string; lado?: number }>()
const persona = computed(() => props.user ?? { imagen_url: props.src, name: props.name })
</script>
