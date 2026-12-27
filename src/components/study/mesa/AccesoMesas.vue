<template>
  <!-- La puerta a estudiar con amigos, desde Enfoque: tu mesa, las que están abiertas o abrir una -->
  <div class="acceso">
    <router-link v-if="estado.mesa" class="acceso__mesa es-mia" :to="`/tabs/study/mesa/${estado.mesa.codigo}`"><span class="acceso__caras"><Retrato v-for="m in estado.mesa.miembros.slice(0, 3)" :key="m.id" :user="m" :lado="38" redondo /></span><span class="crece"><b class="es-corta">{{ estado.mesa.nombre }}</b><small>Tenés tu lugar en la mesa</small></span><span class="acceso__ir">Volver</span></router-link>
    <template v-else>
      <TransitionGroup name="es-lista"><router-link v-for="m in estado.amigos.slice(0, 3)" :key="m.codigo" class="acceso__mesa" :to="`/tabs/study/mesa/${m.codigo}`"><span class="acceso__caras"><Retrato v-for="p in m.personas.slice(0, 3)" :key="p.id" :user="p" :lado="38" redondo /></span><span class="crece"><b class="es-corta">{{ m.nombre }}</b><small class="es-corta">{{ quienes(m) }}</small></span><span class="acceso__ir">Sentarme</span></router-link></TransitionGroup>
      <button type="button" class="acceso__abrir" @click="abriendo = true"><ion-icon :icon="peopleOutline" aria-hidden="true" />{{ estado.amigos.length ? 'Abrir otra mesa' : 'Estudiar con amigos' }}</button>
    </template>
    <HojaEstudio v-if="abriendo" ref="hoja" titulo="Abrir una mesa" @cerrar="abriendo = false"><FormaMesa :inicial="inicial" boton="Abrir la mesa" con-ritmo :ocupado="ocupado" :error="error" @listo="abrir" /></HojaEstudio>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { peopleOutline } from 'ionicons/icons'
import Retrato from '@/components/lau/Retrato.vue'
import type { DatosAbrir, ResumenMesa } from '@/types/mesa'
import { nombreCorto } from '@/utils/mesa/estado'
import { mesas } from '@/utils/mesa/useMesa'
import { useSesion } from '@/utils/useSesion'
import { useStudyScreen } from '@/utils/useStudyScreen'
import HojaEstudio from '../HojaEstudio.vue'
import FormaMesa from './FormaMesa.vue'

const { estado } = mesas
const router = useRouter(), sesion = useSesion()
const abriendo = ref(false), ocupado = ref(false), error = ref(''), hoja = ref<InstanceType<typeof HojaEstudio> | null>(null)
const inicial = computed<DatosAbrir>(() => ({ nombre: `Mesa de ${nombreCorto((sesion.user as any)?.name ?? '')}`.slice(0, 40), visible: true, enfoque_min: 25, corto_min: 5, largo_min: 15, ciclos: 4 }))
const FASES: Record<string, string> = { enfoque: 'en enfoque', cuenta: 'por arrancar', corto: 'en descanso', largo: 'en descanso' }
const quienes = (m: ResumenMesa) => { const n = m.personas.map((p) => nombreCorto(p.name)); return `${n.length > 2 ? `${n[0]} y ${n.length - 1} más` : n.join(' y ')} · ${m.fase ? FASES[m.fase] : 'esperando gente'}` }
async function abrir(datos: DatosAbrir) {
  ocupado.value = true
  error.value = ''
  try { const codigo = await mesas.abrir(datos); hoja.value?.cerrar(); void router.push(`/tabs/study/mesa/${codigo}`) }
  catch (e) { error.value = (e as Error).message }
  finally { ocupado.value = false }
}
const cargar = () => mesas.cargar().catch(() => {}) // sin conexión, Enfoque funciona igual
onMounted(cargar)
useStudyScreen(cargar, ['mesas'], false)
</script>
<style scoped>
.acceso { position: relative; display: grid; gap: 8px; justify-items: center; }
.acceso__mesa { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 64px; padding: 8px 10px 8px 14px; border-radius: 22px; background: var(--lau-superficie); color: var(--lau-tinta); text-decoration: none; box-shadow: var(--lau-sombra-1); transition: transform 200ms var(--lau-asiento); }
.acceso__mesa:active { transform: scale(0.98); } .acceso__mesa.es-mia { background: var(--es-amarillo); color: #172033; }
.acceso__caras { display: flex; flex: none; } .acceso__caras > * + * { margin-left: -14px; }
.acceso__mesa .crece { display: grid; flex: 1; min-width: 0; line-height: 1.3; } .acceso__mesa b { font-family: var(--lau-titular); font-size: 1.0625rem; } .acceso__mesa small { font-size: 0.9375rem; opacity: 0.85; }
.acceso__ir { flex: none; padding: 10px 16px; border-radius: 999px; background: var(--lau-tinta); color: var(--lau-papel); font-weight: 700; } .es-mia .acceso__ir { background: #172033; color: #fff; }
.acceso__abrir { display: inline-flex; align-items: center; justify-content: center; gap: 10px; width: 100%; max-width: 340px; min-height: 54px; border: 2px solid var(--lau-linea-fuerte); border-radius: 999px; background: none; font-family: var(--lau-titular); font-weight: 700; font-size: 1.125rem; transition: transform 160ms var(--lau-curva); }
.acceso__abrir:active { transform: scale(0.97); } .acceso__abrir ion-icon { font-size: 1.5rem; }
</style>
