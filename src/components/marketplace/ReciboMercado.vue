<template>
  <!-- Papel de caja: borde cortado con sierra arriba y abajo -->
  <section class="recibo"><div class="recibo__papel"><slot /></div></section>
</template>

<style scoped>
.recibo { filter: drop-shadow(0 6px 10px rgba(11, 6, 28, 0.16)); }
.recibo__papel { --d: 9px; padding: 26px 20px; background: var(--lau-etiqueta); color: var(--lau-etiqueta-tinta);
  -webkit-mask: conic-gradient(from -45deg at 50% var(--d), #0000, #000 1deg 89deg, #0000 90deg) 50% 0 / calc(var(--d) * 2) 51% repeat-x, conic-gradient(from 135deg at 50% calc(100% - var(--d)), #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / calc(var(--d) * 2) 51% repeat-x;
  mask: conic-gradient(from 135deg at 50% 0, #0000, #000 1deg 89deg, #0000 90deg) 50% 0 / calc(var(--d) * 2) 51% repeat-x, conic-gradient(from -45deg at 50% 100%, #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / calc(var(--d) * 2) 51% repeat-x; }
</style>
