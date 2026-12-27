<template>
  <!-- Un número que cambia rueda como un contador; cada cifra gira hacia su lugar -->
  <span class="vivo"><span class="solo-lector">{{ valor }}</span><span class="vivo__cifras" aria-hidden="true"><span v-for="(c, i) in cifras" :key="cifras.length - i" class="vivo__cifra"><Transition :name="sube ? 'sube' : 'baja'"><b :key="c">{{ c }}</b></Transition></span></span></span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({ valor: { type: [Number, String], default: 0 } })
const cifras = computed(() => [...String(props.valor ?? 0)])
const sube = ref(true)
watch(() => props.valor, (n, a) => (sube.value = Number(n) >= Number(a)))
</script>

<style scoped>
.vivo { display: inline-block; vertical-align: bottom; }
.vivo__cifras { display: inline-flex; font-variant-numeric: tabular-nums; }
.vivo__cifra { position: relative; display: inline-block; overflow: hidden; }
.vivo b { display: inline-block; font-weight: inherit; }
.sube-enter-active, .baja-enter-active { transition: transform 380ms var(--lau-asiento), opacity 160ms ease; }
.sube-leave-active, .baja-leave-active { position: absolute; inset: 0; transition: transform 240ms var(--lau-desliza), opacity 160ms ease; }
.sube-enter-from, .baja-leave-to { transform: translateY(105%); opacity: 0; }
.sube-leave-to, .baja-enter-from { transform: translateY(-105%); opacity: 0; }
</style>
