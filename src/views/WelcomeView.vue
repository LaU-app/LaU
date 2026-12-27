<template>
  <ion-page>
    <ion-content>
      <div ref="raiz" class="hola">
        <header class="hola__marca"><LauLogo :alto="ancho ? 128 : 100" /></header>
        <CarruselFotos class="hola__fotos" sizes="(min-width: 900px) 54vw, 92vw" />
        <div class="hola__texto">
          <h1 tabindex="-1">Tu red universitaria. Todo en un solo lugar.</h1>
          <p>Preguntá lo que no te sale, encontrá quien ya lo resolvió y compartí lo que te funcionó.</p>
          <div class="hola__acciones">
            <router-link class="lau-boton lau-boton--primario lau-boton--ancho" to="/register">Crear cuenta</router-link>
            <router-link class="lau-boton lau-boton--borde lau-boton--ancho" to="/login">Ya tengo cuenta</router-link>
            <router-link class="lau-boton lau-boton--texto lau-boton--ancho" to="/tabs/tab1">Leer el foro sin cuenta</router-link>
          </div>
        </div>
        <ul class="hola__razones">
          <li v-for="r in razones" :key="r.titulo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in r.trazos" :key="d" :d="d" /></svg><h2>{{ r.titulo }}</h2><p>{{ r.texto }}</p></li>
        </ul>
        <ConversacionEjemplo class="hola__ejemplo" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { IonContent, IonPage } from '@ionic/vue'
import CarruselFotos from '@/components/lau/CarruselFotos.vue'
import ConversacionEjemplo from '@/components/lau/ConversacionEjemplo.vue'
import LauLogo from '@/components/lau/LauLogo.vue'
import { CURVAS, animar, revelar } from '@/utils/movimiento'

// Mismos tres motivos e iconos (Tabler, MIT) de la bienvenida original
const razones = [
  { titulo: 'Conectá', texto: 'Con estudiantes de tu carrera.', trazos: ['M5.931 6.936l1.275 4.249m5.607 5.609l4.251 1.275', 'M11.683 12.317l5.759 -5.759', 'M5.5 5.5m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M18.5 5.5m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M18.5 18.5m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M8.5 15.5m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0'] },
  { titulo: 'Compartí', texto: 'Material de estudio que ya te funcionó.', trazos: ['M15 3v4a1 1 0 0 0 1 1h4', 'M6 8v-3a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7', 'M3 15l3 -3l3 3'] },
  { titulo: 'Descubrí', texto: 'Lo que pasa en tu campus y a quién seguir.', trazos: ['M21 12a9 9 0 1 0 -9 9', 'M9 10h.01', 'M15 10h.01', 'M9.5 15c.658 .672 1.56 1 2.5 1', 'M18 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 'M20.2 20.2l1.8 1.8'] },
]
const raiz = ref(null)
const mq = window.matchMedia?.('(min-width: 900px)')
const ancho = ref(Boolean(mq?.matches))
const alCambiar = (e) => (ancho.value = e.matches)
onMounted(() => {
  mq?.addEventListener?.('change', alCambiar)
  // Logo, foto y texto: una sola secuencia corta
  animar(raiz.value.querySelector('.lau-logo'), [{ opacity: 0.3, transform: 'translateY(-18px) rotate(-5deg) scale(0.88)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: CURVAS.asienta })
  revelar(raiz.value.querySelectorAll('.hola__fotos, .hola__texto > *'))
})
onBeforeUnmount(() => mq?.removeEventListener?.('change', alCambiar))
</script>

<style scoped>
.hola { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; max-width: 560px; margin: 0 auto; padding: calc(14px + var(--ion-safe-area-top, 0px)) 20px calc(32px + env(safe-area-inset-bottom)); }
.hola__marca { display: grid; justify-items: center; margin-bottom: 16px; }
.hola__texto { text-align: center; }
h1 { margin-top: 6px; font-family: var(--lau-marquesina); font-weight: 400; font-size: clamp(1.375rem, 6.6vw, 1.75rem); line-height: 1.2; letter-spacing: 0; text-transform: uppercase; outline: none; }
.hola__texto > p { margin: 10px auto 0; max-width: 40ch; color: var(--lau-tinta-2); text-wrap: pretty; }
.hola__acciones { display: grid; gap: 10px; margin-top: 18px; }
.hola__acciones .lau-boton { min-height: 50px; }
.hola__acciones .lau-boton--texto { min-height: 44px; }
.hola__razones { display: grid; gap: 12px; margin: 28px 0; padding: 0; list-style: none; }
.hola__razones li { display: grid; grid-template-columns: 44px 1fr; column-gap: 14px; align-items: center; padding: 14px 16px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-3); background: var(--lau-superficie); }
.hola__razones svg { grid-row: span 2; width: 40px; height: 40px; color: var(--lau-accion); }
.hola__razones h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.125rem; text-transform: uppercase; }
.hola__razones p { margin: 2px 0 0; color: var(--lau-tinta-2); line-height: 1.4; }
@media (min-width: 900px) {
  .hola { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); grid-template-rows: auto 1fr; column-gap: 64px; max-width: 1240px; padding: 48px 40px 64px; }
  .hola__marca { align-self: end; justify-items: start; margin: 0 0 24px; }
  .hola__fotos { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
  .hola__texto { text-align: left; }
  .hola__texto > p { margin-inline: 0; font-size: 1.125rem; }
  h1 { font-size: 2.125rem; line-height: 1.16; }
  .hola__acciones { grid-template-columns: 1fr 1fr; max-width: 460px; }
  .hola__acciones .lau-boton--texto { grid-column: 1 / -1; }
  .hola__razones { grid-column: 1; margin: 40px 0 0; align-content: center; }
  .hola__ejemplo { grid-column: 2; margin-top: 40px; }
}
</style>
