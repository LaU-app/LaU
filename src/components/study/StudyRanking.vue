<template>
  <section class="ranking">
    <header class="podio">
      <div class="podio__tope">
        <h1 class="es-titular">Ranking</h1>
        <div v-marca:pastilla class="podio__periodo" role="group" aria-label="Período"><button v-for="p in PERIODOS" :key="p.id" type="button" :aria-pressed="period === p.id" @click="period = p.id">{{ p.texto }}</button></div>
      </div>
      <div v-if="scopes.length > 1" class="podio__alcance" role="group" aria-label="Comunidad"><button v-for="s in ALCANCES.filter((a) => scopes.includes(a.id))" :key="s.id" type="button" class="es-chip" :aria-pressed="scope === s.id" @click="scope = s.id">{{ s.texto }}</button></div>
      <p v-if="loading && !ranking" class="podio__espera" role="status">Buscando a tu comunidad…</p>
      <!-- Segundo, primero, tercero: el orden visual del podio; el de lectura lo da la lista -->
      <ol v-if="ranking" ref="escalones" class="podio__escalones" :class="{ 'es-cambiando': loading }">
        <li v-for="n in 3" :key="`${n}-${lugar(n)?.id ?? 'libre'}`" class="escalon" :class="`es-${n}`">
          <component :is="lugar(n) ? 'router-link' : 'div'" :to="lugar(n) ? rutaPerfil(personaDe(lugar(n)!)) : undefined" class="escalon__persona">
            <template v-if="lugar(n)">
              <span class="escalon__retrato"><RetratoFicha amplio :persona="personaDe(lugar(n)!)" /></span>
              <span class="escalon__base"><b aria-hidden="true">{{ n }}</b><span class="solo-lector">Puesto {{ n }}:</span><span class="escalon__nombre">{{ esYo(lugar(n)!) ? 'Vos' : cortable(lugar(n)!.username) }}</span><span class="escalon__tiempo">{{ corto(lugar(n)!.seconds) }}</span></span>
            </template>
            <template v-else>
              <span class="escalon__retrato es-libre"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14a27 27 0 1 1 0 54 27 27 0 0 1 0-54zM12 118c2-28 22-42 48-42s46 14 48 42" /></svg></span>
              <span class="escalon__base"><b aria-hidden="true">{{ n }}</b><span class="escalon__nombre">Libre</span></span>
            </template>
          </component>
        </li>
      </ol>
    </header>

    <p v-if="error" class="es-aviso es-aviso--error" role="alert"><span>{{ error }}</span><button @click="load">Reintentar</button></p>
    <div v-if="ranking" class="ranking__cuerpo">
      <div class="ranking__yo es-caja">
        <div class="es-fila">
          <Retrato :user="yo" :lado="52" redondo />
          <div class="crece"><h2>{{ ranking.me ? `Vas en el puesto ${ranking.me.position}` : ranking.ranking_public ? 'Tu lugar te espera' : 'Estás mirando de incógnito' }}</h2><p class="es-suave">{{ mensaje }}</p></div>
        </div>
        <label class="llave"><span><b>Aparecer en el ranking</b><small>Se ven tu usuario, tu retrato y tu tiempo. Salís cuando querás.</small></span><input type="checkbox" role="switch" :checked="preferences.ranking_public" :disabled="busy || !ready" @change="togglePrivacy" /><i aria-hidden="true" /></label>
      </div>

      <div v-if="resto.length || fueraDeLista" class="es-caja ranking__lista">
        <TransitionGroup tag="ol" name="es-lista">
          <li v-for="e in resto" :key="e.id" :class="{ 'es-yo': esYo(e) }">
            <router-link :to="rutaPerfil(personaDe(e))"><b class="puesto">{{ e.position }}</b><Retrato :user="personaDe(e)" :lado="44" redondo /><span class="crece"><b class="es-corta">{{ esYo(e) ? 'Vos' : `@${e.username}` }}</b><span class="es-barra" :style="{ '--v': (e.seconds / ranking.entries[0].seconds) * 100 }"><i /></span></span><strong>{{ corto(e.seconds) }}</strong></router-link>
          </li>
          <li v-if="fueraDeLista" key="yo" class="es-yo es-aparte"><div><b class="puesto">{{ ranking.me!.position }}</b><Retrato :user="yo" :lado="44" redondo /><span class="crece"><b>Vos</b></span><strong>{{ corto(ranking.me!.seconds) }}</strong></div></li>
        </TransitionGroup>
        <button v-if="!showAll && ranking.entries.length > 10" type="button" class="es-chip" @click="showAll = true">Ver los {{ ranking.entries.length }} puestos</button>
      </div>
      <p class="ranking__nota es-suave">{{ period === 'week' ? 'Empieza de nuevo cada lunes.' : 'Empieza de nuevo cada mes.' }} {{ updatedAt }}</p>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Retrato from '@/components/lau/Retrato.vue'
import RetratoFicha from '@/components/lau/RetratoFicha.vue'
import { studyService } from '@/services/studyService'
import type { StudyRanking } from '@/types/study'
import { lluvia } from '@/utils/estudio/fiesta'
import { marca as vMarca } from '@/utils/escenas'
import { saltar } from '@/utils/movimiento'
import { STUDY_TIMEZONE } from '@/utils/studyPresentation'
import { formatStudyTime } from '@/utils/studyTimer'
import { useSesion } from '@/utils/useSesion'
import { rutaPerfil } from '@/utils/usuario'
import { study } from '@/utils/useStudy'

type Puesto = StudyRanking['entries'][number]
const PERIODOS = [{ id: 'week', texto: 'Semana' }, { id: 'month', texto: 'Mes' }], ALCANCES = [{ id: 'global', texto: 'Toda LaU' }, { id: 'university', texto: 'Mi universidad' }, { id: 'career', texto: 'Mi carrera' }]
const { preferences, busy, ready } = study
const sesion = useSesion(), yo = computed(() => (sesion.user ?? undefined) as Record<string, any> | undefined)
const ranking = ref<StudyRanking | null>(null), period = ref('week'), scope = ref('global'), scopes = ref(['global'])
const loading = ref(true), error = ref(''), showAll = ref(false), updatedAt = ref(''), escalones = ref<HTMLElement | null>(null)
const lugar = (n: number) => ranking.value?.entries.find((e) => e.position === n)
const personaDe = (e: Puesto) => ({ id: e.id, username: e.username, name: e.username, imagen_url: e.avatar, retrato: e.retrato })
/** El usuario puede partirse después de cada guion bajo o punto */
const cortable = (u: string) => `@${u}`.replace(/([_.])/g, '$1\u200b')
const esYo = (e: Puesto) => Number(e.id) === Number(yo.value?.id)
const resto = computed(() => (ranking.value?.entries ?? []).filter((e) => e.position > 3).slice(0, showAll.value ? undefined : 7))
const fueraDeLista = computed(() => Boolean(ranking.value?.me && ranking.value.me.position > 3 && !resto.value.some(esYo)))
const corto = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)}` : formatStudyTime(s))
const mensaje = computed(() => {
  const r = ranking.value!, me = r.me
  if (!me) return r.ranking_public ? 'Con tu primer bloque entrás a la lista.' : 'Nadie ve tu tiempo. Tu progreso es solo tuyo.'
  if (me.position === 1) return `${formatStudyTime(me.seconds)} de enfoque. ¡A sostenerlo!`
  const arriba = r.entries.find((e) => e.position === me.position - 1)
  return arriba ? `A ${Math.max(1, Math.ceil((arriba.seconds - me.seconds + 1) / 60))} min de pasar a @${arriba.username}.` : `${formatStudyTime(me.seconds)} de enfoque.`
})
let request = 0, anterior = ''
async function load() {
  const id = ++request
  loading.value = true
  error.value = ''
  try {
    const data = await studyService.ranking(period.value, scope.value)
    if (id !== request) return
    ranking.value = data
    scopes.value = data.available_scopes
    updatedAt.value = `Actualizado ${new Date().toLocaleTimeString('es-SV', { timeZone: STUDY_TIMEZONE, hour: 'numeric', minute: '2-digit', hourCycle: 'h12' }).replace(/\s/g, '\u00a0')}`
    const ahora = [period.value, scope.value, ...data.entries.slice(0, 3).map((e) => e.id)].join()
    if (ahora !== anterior) { anterior = ahora; await nextTick(); subir() }
  } catch { if (id === request) error.value = 'No pudimos cargar el ranking. Probá de nuevo.' } finally { if (id === request) loading.value = false }
}
/** Tercero, segundo, primero: los escalones suben y cada quien cae sobre el suyo */
function subir() {
  escalones.value?.querySelectorAll<HTMLElement>('.escalon').forEach((el) => {
    const orden = el.classList.contains('es-3') ? 0 : el.classList.contains('es-2') ? 1 : 2
    saltar(el.querySelector('.escalon__base'), { transform: 'translateY(105%)' }, { con: 'suave', delay: orden * 170 } as never)
    saltar(el.querySelector('.escalon__retrato'), { transform: 'translateY(-190px) rotate(-14deg)', opacity: 0 } as never, { delay: 260 + orden * 170 } as never)
  })
  if (ranking.value?.me?.position === 1) setTimeout(() => lluvia({ stickers: ['estrella', 'birrete', 'corazon'], cantidad: 22 }), 1000)
}
async function togglePrivacy(event: Event) {
  await study.savePreferences({ ranking_public: !preferences.ranking_public })
  ;(event.target as HTMLInputElement).checked = preferences.ranking_public
}
onMounted(load)
watch([period, scope, study.revision], load)
onBeforeUnmount(() => { request++ })
</script>
<style scoped>
.ranking { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.podio { position: relative; display: grid; gap: 12px; margin: calc(-16px - var(--ion-safe-area-top, 0px)) -16px 0; padding: calc(24px + var(--ion-safe-area-top, 0px)) 16px 0; border-radius: 0 0 34px 34px; background: #3a1d86; color: #fff; overflow: hidden; }
.podio__tope { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.podio__periodo { display: flex; padding: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.16); }
.podio__periodo button { min-height: 44px; padding: 0 18px; border: 0; border-radius: 999px; background: none; font-weight: 650; transition: color 200ms ease; }
.podio__periodo [aria-pressed='true'] { color: #2a1266; }
.podio__periodo :deep(.marca-viva) { background: #fff; }
.podio__alcance { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 2px 16px; }
.podio__alcance .es-chip { border-color: rgba(255, 255, 255, 0.55); flex: none; }
.podio__alcance .es-chip[aria-pressed='true'] { border-color: #fff; background: #fff; color: #2a1266; }
.podio__espera { padding: 90px 0 110px; text-align: center; }
.podio__escalones { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: 6px; max-width: 620px; width: 100%; margin: 10px auto 0 !important; transition: opacity 240ms ease; }
.es-cambiando { opacity: 0.6; }
.escalon { min-width: 0; }
.escalon.es-1 { order: 2; --alto: 188px; --tono: #ffd23f; --sobre: #2b1d00; z-index: 1; }
.escalon.es-2 { order: 1; --alto: 150px; --tono: #7fb4ff; --sobre: #061c4a; }
.escalon.es-3 { order: 3; --alto: 128px; --tono: #ff8a63; --sobre: #3d0f00; }
.escalon__persona { display: grid; justify-items: center; color: inherit; text-decoration: none; border-radius: 18px; }
.escalon__retrato { display: block; width: 88%; margin-bottom: -13%; position: relative; z-index: 1; transition: translate 260ms var(--lau-asiento); }
.es-1 .escalon__retrato { width: 104%; }
a.escalon__persona:active .escalon__retrato { translate: 0 -8px; }
.escalon__retrato.es-libre { width: 66%; margin-bottom: -6px; }
.es-libre path { fill: none; stroke: rgba(255, 255, 255, 0.5); stroke-width: 4; stroke-dasharray: 9 9; stroke-linecap: round; }
.escalon__base { position: relative; z-index: 2; display: grid; align-content: start; justify-items: center; width: 100%; height: var(--alto); padding: 10px 6px 0; border-radius: 16px 16px 0 0; background: var(--tono); color: var(--sobre); text-align: center; }
.escalon__base > b { font-family: var(--lau-marquesina); font-weight: 400; font-size: 2.75rem; line-height: 1; }
.es-1 .escalon__base > b { font-size: 4rem; }
.es-3 .escalon__base > b { font-size: 2.25rem; }
.escalon__nombre { max-width: 100%; font-weight: 700; font-size: 0.9375rem; line-height: 1.2; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.escalon__tiempo { font-size: 0.9375rem; line-height: 1.3; }
.ranking__cuerpo { display: grid; gap: 14px; }
.ranking__yo { display: grid; gap: 12px; }
.ranking__yo .llave { padding-top: 12px; border-top: 1px solid var(--lau-linea); }
.ranking__lista { padding-block: 8px; }
.ranking__lista ol { position: relative; }
.ranking__lista li > * { display: flex; align-items: center; gap: 12px; min-height: 66px; margin: 0 -10px; padding: 6px 10px; border-radius: 18px; color: inherit; text-decoration: none; }
.ranking__lista .crece { display: grid; gap: 6px; flex: 1; min-width: 0; }
.ranking__lista .crece b { font-weight: 650; }
.ranking__lista .es-barra { height: 6px; }
.ranking__lista strong { font-family: var(--lau-titular); white-space: nowrap; }
.puesto { min-width: 30px; font: 400 1.375rem var(--lau-marquesina); text-align: center; }
.es-yo > * { background: var(--lau-accion-suave); }
.es-aparte { margin-top: 8px; padding-top: 8px; border-top: 2px dashed var(--lau-linea); }
.ranking__lista .es-chip { width: 100%; margin: 8px 0; }
.ranking__nota { text-align: center; text-wrap: balance; }
@media (hover: hover) { .ranking__lista li:not(.es-yo) > a:hover { background: var(--lau-superficie-2); } a.escalon__persona:hover .escalon__retrato { translate: 0 -10px; } }
@media (min-width: 768px) { .podio { margin: 0; padding: 30px 32px 0; border-radius: 38px; } .escalon.es-1 { --alto: 208px; } .escalon.es-2 { --alto: 152px; } .escalon.es-3 { --alto: 126px; } .podio__escalones { gap: 12px; } .escalon__retrato { width: 78%; } .es-1 .escalon__retrato { width: 92%; } .escalon__nombre, .escalon__tiempo { font-size: 1rem; } .podio__alcance { margin: 0; padding: 0; } }
@media (min-width: 1000px) { .ranking { gap: 20px; } .ranking__cuerpo { grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 20px; align-items: start; } .ranking__nota { grid-column: 1; text-align: left; padding-left: 8px; } .ranking__lista { grid-column: 2; grid-row: 1 / span 2; } .ranking__cuerpo:not(:has(.ranking__lista)) { grid-template-columns: minmax(0, 620px); justify-content: center; } }
@media (prefers-reduced-motion: reduce) { .escalon__retrato, .podio__escalones { transition: none; } }
</style>
