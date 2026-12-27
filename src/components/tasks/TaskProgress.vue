<template>
  <!-- Los bloques de una tarea como tomates: hechos, el que corre y los que faltan -->
  <div class="bloques" role="img" :aria-label="estimated ? `${completed} de ${estimated} bloques` : `${completed} bloques, sin meta`">
    <TomateCiclo v-for="n in Math.min(total, 12)" :key="n" :lleno="n <= completed" :avance="active && n === completed + 1 ? avance : null" />
    <span v-if="total > 12" class="bloques__mas">+{{ total - 12 }}</span>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import TomateCiclo from '@/components/study/TomateCiclo.vue'
const props = withDefaults(defineProps<{ completed?: number; estimated?: number | null; active?: boolean; avance?: number }>(), { completed: 0, estimated: null, active: false, avance: 0 })
const total = computed(() => Math.max(props.estimated || 0, props.completed + (props.active ? 1 : 0), 1))
</script>
<style scoped>
.bloques { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.bloques .tomate { width: var(--tomate, 38px); }
.bloques__mas { font: 700 1.125rem var(--lau-titular); margin-left: 4px; }
</style>
