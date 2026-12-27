<template>
  <div class="esqueleto" aria-hidden="true">
    <div><span class="lau-esqueleto" style="width: 40px; height: 40px; border-radius: 13px" /><p><span class="lau-esqueleto" style="width: 130px; height: 14px" /><span class="lau-esqueleto" style="width: 90px; height: 12px" /></p></div>
    <span class="lau-esqueleto" style="width: 86%; height: 20px" /><span class="lau-esqueleto" style="width: 100%; height: 14px" /><span class="lau-esqueleto" style="width: 64%; height: 14px" />
  </div>
</template>

<style scoped>
.esqueleto { display: grid; gap: 10px; padding: 16px 16px 58px; }
.esqueleto + .esqueleto { border-top: 1px solid var(--lau-linea); }
.esqueleto div { display: flex; gap: 10px; }
.esqueleto p { display: grid; gap: 8px; margin: 4px 0; }
</style>
