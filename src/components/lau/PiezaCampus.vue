<template>
  <!-- Objetos de campus dibujados para LaU. Los colores son del objeto, no del tema. -->
  <svg class="pieza" :viewBox="PIEZAS[nombre]?.caja ?? '0 0 96 96'" aria-hidden="true" focusable="false">
    <template v-if="nombre === 'calculadora'">
      <rect x="14" y="4" width="68" height="88" rx="13" fill="#172033" /><rect x="14" y="4" width="68" height="83" rx="13" fill="#2b3a57" />
      <rect x="22" y="13" width="52" height="19" rx="5" fill="#cfe6d3" /><path d="M54 26.500v-8l-4 2.500M61 19.500h8c0 4-8 3.500-8 7h8" fill="none" stroke="#1c4a39" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" />
      <g fill="#eef1f7"><rect x="22" y="39" width="10" height="9" rx="3" /><rect x="36" y="39" width="10" height="9" rx="3" /><rect x="50" y="39" width="10" height="9" rx="3" /><rect x="22" y="53" width="10" height="9" rx="3" /><rect x="36" y="53" width="10" height="9" rx="3" /><rect x="50" y="53" width="10" height="9" rx="3" /><rect x="22" y="67" width="24" height="10" rx="3" /><rect x="50" y="67" width="10" height="10" rx="3" /></g>
      <g fill="#ff6b35"><rect x="64" y="39" width="10" height="9" rx="3" /><rect x="64" y="53" width="10" height="24" rx="3" /></g>
    </template>
    <template v-else-if="nombre === 'libreta'">
      <path d="M22 10h54a8 8 0 0 1 8 8v62a8 8 0 0 1-8 8H22z" fill="#173fa6" /><path d="M22 8h50a8 8 0 0 1 8 8v60a8 8 0 0 1-8 8H22z" fill="#2054d8" />
      <rect x="33" y="21" width="36" height="24" rx="3" fill="#fffdf5" /><path d="M39 29.500h24M39 37h15" stroke="#172033" stroke-width="2.600" stroke-linecap="round" />
      <path d="M62 8h8v24l-4-4-4 4z" fill="#ff6b35" /><path d="M25 8v76" stroke="#173fa6" stroke-width="3" />
      <g fill="none" stroke="#aab3c4" stroke-width="4" stroke-linecap="round"><path d="M14 20h14M14 33h14M14 46h14M14 59h14M14 72h14" /></g>
    </template>
    <template v-else-if="nombre === 'carne'">
      <path d="M48 2v18" stroke="#137653" stroke-width="9" /><rect x="40" y="15" width="16" height="9" rx="4" fill="#8a93a5" />
      <rect x="10" y="22" width="76" height="70" rx="11" fill="#cfcabc" /><rect x="10" y="20" width="76" height="69" rx="11" fill="#fffdf5" /><path d="M10 31a11 11 0 0 1 11-11h54a11 11 0 0 1 11 11v7H10z" fill="#137653" />
      <rect x="19" y="46" width="24" height="30" rx="6" fill="#d5e2ff" /><circle cx="31" cy="56.500" r="5.500" fill="#2054d8" /><path d="M21.500 76c0-8 4-12.500 9.500-12.500s9.500 4.500 9.500 12.500z" fill="#2054d8" />
      <path d="M51 51h25M51 60h18" stroke="#172033" stroke-width="3.400" stroke-linecap="round" /><path d="M51 71c4-2.600 7 1.200 11 0s5-2 10-.8" fill="none" stroke="#137653" stroke-width="3.400" stroke-linecap="round" />
    </template>
    <template v-else-if="nombre === 'lapiz'">
      <g transform="rotate(38 48 48)"><path d="M38 10h20v60L48 90 38 70z" fill="#ffc24b" /><path d="M44.500 10h7v60h-7z" fill="#ffd98a" /><path d="M38 70h20L48 90z" fill="#f4dcb8" /><path d="M44.600 83h6.800L48 90z" fill="#172033" /><rect x="38" y="4" width="20" height="13" rx="5" fill="#f08d86" /><rect x="38" y="13" width="20" height="8" fill="#a9b1c1" /></g>
    </template>
    <template v-else-if="nombre === 'taza'">
      <path d="M68 40h7a12 12 0 0 1 0 24h-7" fill="none" stroke="#d9502a" stroke-width="7" /><path d="M14 32h58v32a20 20 0 0 1-20 20H34a20 20 0 0 1-20-20z" fill="#ff6b35" /><ellipse cx="43" cy="32" rx="29" ry="8" fill="#ffd9c8" /><ellipse cx="43" cy="33" rx="23" ry="5" fill="#5a2f1d" />
      <path d="M27 54c5-3 9 1.500 14 .2s7-2 15-.8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" /><path d="M35 20c-4-5 4-7 0-13M50 20c-4-5 4-7 0-13" stroke="#aab3c4" stroke-width="3.400" fill="none" stroke-linecap="round" />
    </template>
    <template v-else-if="nombre === 'vinilo'">
      <circle cx="48" cy="49" r="42" fill="#0d1220" /><circle cx="48" cy="47" r="42" fill="#20283a" /><g fill="none" stroke="#3c475f" stroke-width="1.800"><circle cx="48" cy="47" r="35" /><circle cx="48" cy="47" r="29" /><circle cx="48" cy="47" r="23" /></g><circle cx="48" cy="47" r="15" fill="#7436c0" /><path d="M41 49c4-2 6 1 9 .2" stroke="#fff" stroke-width="2.400" stroke-linecap="round" fill="none" /><circle cx="48" cy="43" r="2.600" fill="#fffdf5" /><path d="M20 30a33 33 0 0 1 17-14" stroke="#7a86a0" stroke-width="4" stroke-linecap="round" fill="none" />
    </template>
  </svg>
</template>

<script>
export const PIEZAS = {
  calculadora: { texto: 'Calculadora' }, libreta: { texto: 'Libreta' }, carne: { texto: 'Carné' }, lapiz: { texto: 'Lápiz' }, taza: { texto: 'Café' }, vinilo: { texto: 'Vinilo' },
}
</script>
<script setup>
defineProps({ nombre: { type: String, required: true } })
</script>

<style scoped>
.pieza { display: block; width: 100%; height: auto; overflow: visible; filter: drop-shadow(0 3px 4px rgba(23, 32, 51, 0.22)); }
</style>
