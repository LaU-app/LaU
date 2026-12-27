<template>
  <!-- Los próximos siete días con lo que vence en cada uno. Tocar un día deja solo lo suyo y anota ahí lo nuevo -->
  <div class="dias" role="group" aria-label="Tareas por día">
    <button v-for="(d, i) in dias" :key="d.dia" type="button" :aria-pressed="modelValue === d.dia" @click="$emit('update:modelValue', modelValue === d.dia ? null : d.dia)">
      <span class="solo-lector">{{ i === 0 ? 'Hoy' : nombreDia(d.dia) }}: {{ d.n }} {{ d.n === 1 ? 'tarea' : 'tareas' }}</span><span aria-hidden="true">{{ i === 0 ? 'Hoy' : letraDia(d.dia) }}</span><b aria-hidden="true">{{ Number(d.dia.slice(8)) }}</b><i aria-hidden="true"><em v-for="n in Math.min(d.n, 3)" :key="n" /></i>
    </button>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { cerrada, diaDe, letraDia, nombreDia, sumarDias, type Tarea } from '@/utils/estudio/tareas'
const props = defineProps<{ tareas: Tarea[]; modelValue: string | null }>()
defineEmits<{ (e: 'update:modelValue', dia: string | null): void }>()
const dias = computed(() => { const hoy = diaDe(); return Array.from({ length: 7 }, (_, i) => { const dia = sumarDias(hoy, i); return { dia, n: props.tareas.filter((t) => !cerrada(t) && t.due_date && diaDe(t.due_date) === dia).length } }) })
</script>
<style scoped>
.dias { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.dias button { display: grid; justify-items: center; align-content: center; gap: 1px; min-height: 74px; padding: 6px 0; border: 0; border-radius: 18px; background: rgba(255, 255, 255, 0.5); color: #172033; font-size: 0.9375rem; line-height: 1.2; transition: background-color 200ms ease, transform 180ms var(--lau-asiento); }
.dias button:active { transform: scale(0.93); }
.dias b { font-family: var(--lau-titular); font-size: 1.375rem; line-height: 1.15; }
.dias i { display: flex; gap: 3px; height: 8px; }
.dias em { width: 7px; height: 7px; border-radius: 50%; background: #d92b17; }
.dias [aria-pressed='true'] { background: #172033; color: #fff; transform: translateY(-4px); }
.dias [aria-pressed='true'] em { background: #ff8a7d; }
</style>
