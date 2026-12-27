<template>
  <!-- Conversación de muestra, rotulada como tal: explica para qué sirve LaU sin inventar actividad -->
  <figure class="ejemplo">
    <figcaption>Ejemplo de una conversación</figcaption>
    <div class="ejemplo__hoja">
      <PiezaCampus nombre="calculadora" class="ejemplo__pieza" />
      <p class="ejemplo__quien"><span class="ejemplo__foto" aria-hidden="true">L</span><span><strong>Lucía</strong><small>Cálculo I</small></span></p>
      <p class="ejemplo__pregunta">¿Cómo plantearon el ejercicio 4?</p>
      <div class="ejemplo__respuesta">
        <p class="ejemplo__quien"><span class="ejemplo__foto es-verde" aria-hidden="true">D</span><strong>Diego</strong></p>
        <p>Revisá el orden de los límites: primero evaluá arriba y después restá abajo.</p>
        <p class="ejemplo__util">Me sirve <b>3</b><svg viewBox="0 0 72 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5.400c8-3.600 13.500 1.900 21 .4 7.800-1.600 12.400-2.800 20.300-1.700 8.200 1.100 14.200 2.200 26.700-.3" /></svg></p>
      </div>
    </div>
  </figure>
</template>

<script setup>
import PiezaCampus from './PiezaCampus.vue'
</script>

<style scoped>
.ejemplo { width: 100%; max-width: 400px; margin: 0 auto; }
figcaption { margin-bottom: 26px; font-size: 0.9375rem; color: var(--lau-tinta-2); }
.ejemplo__hoja { position: relative; padding: 20px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); background: var(--lau-superficie); box-shadow: var(--lau-sombra-2); }
.ejemplo__pieza { position: absolute; top: -26px; right: 14px; width: 58px; rotate: 10deg; }
.ejemplo__quien { display: flex; align-items: center; gap: 10px; margin: 0; line-height: 1.25; }
.ejemplo__quien small { display: block; font-size: 0.875rem; font-weight: 650; color: var(--lau-accion); }
.ejemplo__foto { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 12px; background: var(--lau-accion-suave); color: var(--lau-accion); font-family: var(--lau-titular); font-weight: 700; }
.ejemplo__foto.es-verde { width: 28px; height: 28px; border-radius: 9px; background: var(--lau-util-suave); color: var(--lau-util); }
.ejemplo__pregunta { margin: 10px 0 14px; font-family: var(--lau-titular); font-weight: 650; font-size: 1.3125rem; line-height: 1.25; }
.ejemplo__respuesta { padding-left: 14px; border-left: 3px solid var(--lau-util); }
.ejemplo__respuesta > p:nth-child(2) { margin: 6px 0 10px; }
.ejemplo__util { position: relative; display: inline-block; margin: 0; padding: 7px 14px 10px; border-radius: 999px; background: var(--lau-util-suave); color: var(--lau-util); font-weight: 650; font-size: 0.9375rem; line-height: 1.2; }
.ejemplo__util b { margin-left: 6px; }
.ejemplo__util svg { position: absolute; left: 13px; bottom: 5px; width: 66px; height: 6px; overflow: visible; }
.ejemplo__util path { fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
@media (min-width: 900px) { .ejemplo__hoja { padding: 26px; rotate: -1.2deg; } }
</style>
