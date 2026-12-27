<template>
  <!-- Los iconos con los que LaU siempre mostró foto, música, archivo y encuesta (Tabler, MIT) -->
  <svg class="icono-tipo" viewBox="0 0 24 24" :fill="RELLENOS.includes(tipo) ? 'currentColor' : 'none'" :stroke="RELLENOS.includes(tipo) ? 'none' : 'currentColor'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path v-for="d in TRAZOS[tipo]" :key="d" :d="d" /></svg>
</template>

<script>
const RELLENOS = ['foto', 'archivo']
const TRAZOS = {
  foto: ['M8.813 11.612c.457 -.38 .918 -.38 1.386 .011l.108 .098l4.986 4.986l.094 .083a1 1 0 0 0 1.403 -1.403l-.083 -.094l-1.292 -1.293l.292 -.293l.106 -.095c.457 -.38 .918 -.38 1.386 .011l.108 .098l4.674 4.675a4 4 0 0 1 -3.775 3.599l-.206 .005h-12a4 4 0 0 1 -3.98 -3.603l6.687 -6.69l.106 -.095zm9.187 -9.612a4 4 0 0 1 3.995 3.8l.005 .2v9.585l-3.293 -3.292l-.15 -.137c-1.256 -1.095 -2.85 -1.097 -4.096 -.017l-.154 .14l-.307 .306l-2.293 -2.292l-.15 -.137c-1.256 -1.095 -2.85 -1.097 -4.096 -.017l-.154 .14l-5.307 5.306v-9.585a4 4 0 0 1 3.8 -3.995l.2 -.005h12zm-2.99 5l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007z'],
  musica: ['M3 16.5h2v.5h-2z', 'M8 16.5h2.5v.5h-2.5z', 'M16 17h-2.5v-.5h2.5z', 'M21.5 17h-2.5v-.5h2.5z', 'M21.5 13h-2.5v.5h2.5z', 'M21.5 9.5h-2.5v.5h2.5z', 'M21.5 6h-2.5v.5h2.5z', 'M16 13h-2.5v.5h2.5z', 'M8 13.5h2.5v-.5h-2.5z', 'M8 9.5h2.5v.5h-2.5z'],
  archivo: ['M12 2l.117 .007a1 1 0 0 1 .876 .876l.007 .117v4l.005 .15a2 2 0 0 0 1.838 1.844l.157 .006h4l.117 .007a1 1 0 0 1 .876 .876l.007 .117v9a3 3 0 0 1 -2.824 2.995l-.176 .005h-10a3 3 0 0 1 -2.995 -2.824l-.005 -.176v-14a3 3 0 0 1 2.824 -2.995l.176 -.005zm2 14h-4a1 1 0 0 0 0 2h4a1 1 0 0 0 0 -2m-3.995 -4h-.01a1 1 0 0 0 0 2h.01a1 1 0 0 0 0 -2m4 0h-.01a1 1 0 0 0 0 2h.01a1 1 0 0 0 0 -2', 'M19 7h-4l-.001 -4.001z'],
  encuesta: ['M3 12m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v7a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z', 'M15 8m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z', 'M9 3m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v15a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z'],
  texto: ['M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1', 'M20.385 6.585a2.100 2.100 0 0 0 -2.970 -2.970l-8.415 8.385v3h3l8.385 -8.415z', 'M16 5l3 3'],
}
/** Un tipo = un nombre, un icono y un color, en la caja rápida, el editor y los adjuntos */
export const TIPOS_HILO = [
  { id: 'foto', texto: 'Foto', tono: 'foto' },
  { id: 'musica', texto: 'Música', tono: 'musica' },
  { id: 'archivo', texto: 'Archivo', tono: 'archivo' },
  { id: 'encuesta', texto: 'Encuesta', tono: 'encuesta' },
]
</script>
<script setup>
defineProps({ tipo: { type: String, required: true } })
</script>

<style scoped>
.icono-tipo { display: block; flex: none; width: 1.375rem; height: 1.375rem; color: var(--tono, currentColor); }
</style>
