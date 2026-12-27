<template>
  <!-- El cielo de la escena: la hora real en reposo, estrellas en el enfoque, nubes en el descanso y un atardecer con volcán en el largo -->
  <div class="cielo" :class="`cielo--${clase}`" aria-hidden="true">
    <i class="cielo__astro" />
    <svg class="cielo__estrellas" viewBox="0 0 400 220" preserveAspectRatio="xMidYMin slice"><path v-for="([x, y, r], i) in ESTRELLAS" :key="i" :d="`M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q-${r * 0.82} ${r * 0.18}-${r} ${r}q-${r * 0.18}-${r * 0.82}-${r}-${r}q${r * 0.82}-${r * 0.18} ${r}-${r}z`" /></svg>
    <svg class="cielo__volcan" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice"><path d="M-10 150L96 40q8-8 18-2 10 7 20 0 9-6 17 2L262 150z" class="lejos" /><path d="M150 150L268 66q9-6 17 0 7 5 15 0 9-5 16 2L420 150z" class="cerca" /></svg>
    <svg v-for="n in 3" :key="n" class="cielo__nube" :class="`nube-${n}`" viewBox="0 0 120 52"><path d="M20 50a16 16 0 0 1-1-32 25 25 0 0 1 46-7 19 19 0 0 1 30 11 14 14 0 0 1 3 28z" /></svg>
  </div>
</template>
<script setup lang="ts">
defineProps<{ clase: 'manana' | 'dia' | 'tarde' | 'noche' | 'foco' | 'corto' | 'largo' }>()
const ESTRELLAS = [[34, 104, 6], [206, 16, 4], [158, 78, 3], [244, 34, 5], [288, 84, 4], [312, 22, 5], [366, 98, 4], [70, 118, 3], [336, 128, 5], [24, 168, 4], [380, 176, 3]]
</script>
<style scoped>
.cielo { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; background: var(--cielo); transition: background-color 700ms ease; }
.cielo { --alto: var(--ion-safe-area-top, 0px); } /* lo que ocupa la barra de estado corre todo hacia abajo */
.cielo > * { position: absolute; transition: transform 900ms var(--lau-desliza), opacity 500ms ease; }
.cielo__astro { left: 12%; top: calc(84px + var(--alto)); width: 74px; height: 74px; border-radius: 50%; background: var(--astro); }
.cielo__estrellas { inset: var(--alto) 0 0; width: 100%; height: 220px; fill: #fff; opacity: 0; transform: translateY(-20px); }
.cielo__volcan { left: 0; right: 0; top: calc(214px + var(--alto)); width: 100%; height: 190px; opacity: 0; transform: translateY(60%); }
.cielo__volcan .lejos { fill: var(--lejos, #c2608f); }
.cielo__volcan .cerca { fill: var(--cerca, #7a3f8f); }
.cielo__nube { fill: var(--nube, #fff); overflow: visible; }
.nube-1 { left: -14px; top: calc(172px + var(--alto)); width: 118px; }
.nube-2 { right: -26px; top: calc(96px + var(--alto)); width: 132px; }
.nube-3 { right: 24%; top: calc(14px + var(--alto)); width: 74px; opacity: 0.8; }
:is(.cielo--noche, .cielo--foco) .cielo__estrellas { opacity: 0.9; transform: none; }
.cielo--foco .cielo__estrellas { opacity: 0.22; }
.cielo--foco .cielo__astro { opacity: 0; transform: translateY(-90px); }
:is(.cielo--noche, .cielo--foco) .nube-1 { transform: translateX(-120px); opacity: 0; }
:is(.cielo--noche, .cielo--foco) .nube-2 { transform: translateX(150px); opacity: 0; }
:is(.cielo--noche, .cielo--foco) .nube-3 { transform: translateY(-70px); opacity: 0; }
/* De noche el astro es una luna: el mordisco es del color del cielo */
.cielo--noche .cielo__astro { width: 58px; height: 58px; background: var(--cielo); box-shadow: inset -15px 5px 0 0 var(--astro); border-radius: 50%; transform: rotate(24deg); }
.cielo--tarde .cielo__astro { transform: translateY(58px) scale(1.16); }
.cielo--largo .cielo__astro { transform: translate(6px, 88px) scale(1.5); }
.cielo--largo .cielo__volcan { opacity: 1; transform: none; }
@media (min-width: 1000px) { .cielo__astro { left: 14%; top: 116px; width: 96px; height: 96px; } .nube-1 { left: 4%; top: 262px; width: 160px; } .nube-2 { right: 3%; top: 150px; width: 170px; } .nube-3 { width: 100px; } .cielo__estrellas { height: 360px; } .cielo__volcan { top: 236px; height: 310px; } }
@media (prefers-reduced-motion: reduce) { .cielo, .cielo > * { transition: none; } }
</style>
