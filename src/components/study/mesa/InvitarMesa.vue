<template>
  <!-- Guardarle un lugar a alguien: tus amistades de LaU, o el enlace para quien sea -->
  <div class="invitar">
    <button type="button" class="invitar__codigo" @click="compartir"><small>Código de la mesa</small><b>{{ mesa.codigo }}</b><span><ion-icon :icon="shareSocialOutline" aria-hidden="true" />Compartir enlace</span></button>
    <label class="solo-lector" for="invitar-busca">Buscar entre tus amigos</label><input id="invitar-busca" v-model="busca" class="lau-entrada" type="search" placeholder="Buscar entre tus amigos" autocomplete="off" />
    <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
    <ul class="invitar__lista" :aria-busy="cargando">
      <li v-for="p in amigos" :key="p.id"><Retrato :user="p" :lado="46" /><span class="crece"><b class="es-corta">{{ p.name }}</b><small class="es-corta">@{{ p.username }}</small></span>
        <button type="button" class="lau-boton" :class="{ 'lau-boton--primario': !invitados.has(p.id) }" :disabled="invitados.has(p.id) || enviando === p.id" @click="invitar(p, $event)">{{ invitados.has(p.id) ? 'Invitado' : 'Invitar' }}</button></li>
    </ul>
    <p v-if="!cargando && !amigos.length" class="invitar__nada">{{ busca ? 'No encontramos a nadie con ese nombre entre tus amigos.' : 'Aquí aparecen las personas que se siguen mutuamente con vos y no están en la mesa. Mientras tanto, compartí el enlace.' }}</p>
  </div>
</template>
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { shareSocialOutline } from 'ionicons/icons'
import Retrato from '@/components/lau/Retrato.vue'
import { mesasService } from '@/services/mesasService'
import type { FotoMesa, Persona } from '@/types/mesa'
import { compartirEnlace } from '@/utils/compartir'
import { estallar } from '@/utils/estudio/fiesta'

const props = defineProps<{ mesa: FotoMesa }>()
const amigos = ref<Persona[]>([]), invitados = ref(new Set<number>()), busca = ref(''), error = ref(''), cargando = ref(true), enviando = ref<number | null>(null)
let turno = 0, espera: ReturnType<typeof setTimeout> | undefined
async function cargar() {
  const mio = ++turno
  cargando.value = true
  try { const L = await mesasService.amigos(props.mesa.codigo, busca.value.trim()); if (mio === turno) { amigos.value = L; error.value = '' } }
  catch (e) { if (mio === turno) error.value = (e as Error).message }
  finally { if (mio === turno) cargando.value = false }
}
async function invitar(p: Persona, e: MouseEvent) {
  const boton = e.currentTarget as HTMLElement
  enviando.value = p.id
  try { await mesasService.invitar(props.mesa.codigo, [p.id]); invitados.value = new Set([...invitados.value, p.id]); estallar(boton, { stickers: ['corazon', 'estrella'], cantidad: 8, fuerza: 0.6 }) }
  catch (err) { error.value = (err as Error).message }
  finally { enviando.value = null }
}
const compartir = () => compartirEnlace({ ruta: `/tabs/study/mesa/${props.mesa.codigo}`, texto: `Vení a estudiar conmigo en «${props.mesa.nombre}»`, dialogo: 'Invitar a la mesa' })
watch(busca, () => { clearTimeout(espera); espera = setTimeout(cargar, 300) })
onMounted(cargar)
onBeforeUnmount(() => { turno++; clearTimeout(espera) })
</script>
<style scoped>
.invitar { display: grid; gap: 14px; }
.invitar__codigo { display: grid; justify-items: center; gap: 2px; padding: 14px; border: 0; border-radius: 24px; background: var(--es-amarillo); color: #172033; transition: transform 200ms var(--lau-asiento); }
.invitar__codigo:active { transform: scale(0.97); }
.invitar__codigo small { font-weight: 600; } .invitar__codigo b { font: 800 2.375rem/1.1 'Reloj LaU', var(--lau-titular); letter-spacing: 0.14em; margin-right: -0.14em; }
.invitar__codigo span { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.invitar__lista { display: grid; gap: 4px; }
.invitar__lista li { display: flex; align-items: center; gap: 12px; min-height: 60px; }
.invitar__lista .crece { display: grid; flex: 1; min-width: 0; line-height: 1.3; } .invitar__lista small { color: var(--lau-tinta-2); font-size: 0.9375rem; }
.invitar__nada { color: var(--lau-tinta-2); text-align: center; text-wrap: balance; }
</style>
