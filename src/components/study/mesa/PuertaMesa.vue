<template>
  <!-- Antes de sentarse: quiénes están, en qué andan y qué vas a estudiar vos -->
  <form class="puerta" @submit.prevent="$emit('sentarse', tema.trim() || null)">
    <ArbolMesa class="puerta__arbol" :segundos="mesa.segundos" />
    <div class="puerta__gente" aria-hidden="true"><span v-for="(m, i) in mesa.miembros.slice(0, 5)" :key="m.id" :style="{ '--i': i - (Math.min(5, mesa.miembros.length) - 1) / 2 }"><RetratoFicha amplio :persona="m" /></span></div>
    <div class="puerta__hoja">
    <h1 class="es-titular">{{ mesa.nombre }}</h1>
    <p class="puerta__quien">{{ quienes }}</p>
    <p class="puerta__fase">{{ fase }}</p>
    <label class="puerta__tema"><span>¿Qué vas a estudiar? <small>Lo ve la mesa</small></span><input v-model="tema" class="lau-entrada" type="text" maxlength="40" autocomplete="off" placeholder="Opcional: derivadas, ensayo…" /></label>
    <p v-if="conEnfoque" class="puerta__nota">Tenés un enfoque corriendo. Al sentarte, se guarda y seguís con la mesa.</p>
    <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
    <button class="puerta__ir es-principal" :disabled="ocupado || llena">{{ llena ? 'La mesa está llena' : ocupado ? 'Acomodándote…' : 'Sentarme' }}</button>
    </div>
  </form>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import ArbolMesa from './ArbolMesa.vue'
import type { FotoMesa, Momento } from '@/types/mesa'
import { nombreCorto } from '@/utils/mesa/estado'
import { enReloj } from '@/utils/mesa/reloj'

const props = defineProps<{ mesa: FotoMesa; momento: Momento | null; ahora: number; conEnfoque: boolean; ocupado: boolean; error: string }>()
defineEmits<{ (e: 'sentarse', tema: string | null): void }>()
const tema = ref('')
const llena = computed(() => props.mesa.miembros.length >= props.mesa.tope)
const quienes = computed(() => { const n = props.mesa.miembros.map((m) => nombreCorto(m.name)), resto = n.length - 3; return n.length === 1 ? `${n[0]} te espera` : resto > 0 ? `${n.slice(0, 3).join(', ')} y ${resto} más` : `${n.slice(0, -1).join(', ')} y ${n.at(-1)}` })
const fase = computed(() => { const m = props.momento, falta = m ? enReloj(m.termina - props.ahora) : ''; return !m ? 'Todavía no arrancan' : m.fase === 'enfoque' ? `En enfoque · quedan ${falta}` : m.fase === 'cuenta' ? '¡Están por arrancar!' : `En descanso · vuelven en ${falta}` })
</script>
<style scoped>
.puerta { position: relative; z-index: 1; margin: -44px -16px 0; text-align: center; }
.puerta__arbol { width: min(400px, 100%); margin: 0 auto -92px; }
.puerta__hoja { position: relative; z-index: 1; display: grid; justify-items: center; gap: 8px; padding: 30px 16px 0; border-radius: 34px 34px 0 0; background: var(--lau-papel); }
.puerta__hoja > * { max-width: 440px; }
.puerta__gente { position: relative; display: flex; justify-content: center; height: 146px; margin-bottom: -14px; }
.puerta__gente span { width: 124px; margin: 0 -18px; transform: rotate(calc(var(--i) * 6deg)) translateY(calc(var(--i) * var(--i) * 5px)); animation: asoma 560ms var(--lau-asiento) calc((var(--i) + 2) * 70ms) backwards; }
@keyframes asoma { from { transform: translateY(70px) scale(0.6); opacity: 0; } }
.puerta__quien { font-size: 1.1875rem; } .puerta__fase { color: var(--lau-tinta-2); font-weight: 600; font-variant-numeric: tabular-nums; }
.puerta__tema { display: grid; gap: 6px; width: 100%; margin-top: 16px; text-align: left; } .puerta__tema span { font-family: var(--lau-titular); font-weight: 700; } .puerta__tema small { font: 500 0.9375rem var(--lau-texto); color: var(--lau-tinta-2); }
.puerta__nota { padding: 10px 16px; border-radius: 16px; background: var(--lau-superficie-2); }
.puerta__ir { margin-top: 10px; }
@media (prefers-reduced-motion: reduce) { .puerta__gente span { animation: none; } }
</style>
