<template>
  <!-- La sesión sigue con vos fuera de Enfoque: cuánto falta, pausar y volver -->
  <Transition name="pildora">
    <div v-if="visible" class="pildora-zona" :class="{ 'on-study-screen': enEstudio }">
      <div class="pildora" :class="{ 'es-descanso': timer.phase !== 'focus' }">
        <button type="button" class="pildora__ir" @click="goToFocus">
          <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" /><circle class="va" cx="22" cy="22" r="18" pathLength="100" :stroke-dasharray="`${falta} 110`" /></svg>
          <span><b>{{ clock }}</b><span class="solo-lector"> restantes. </span><small>{{ detalle }}</small></span>
        </button>
        <button type="button" class="pildora__control" :disabled="study.busy.value" :aria-label="timer.status === 'running' ? 'Pausar sesión' : 'Continuar sesión'" @click="togglePause"><ion-icon :icon="timer.status === 'running' ? pause : play" aria-hidden="true" /></button>
      </div>
    </div>
  </Transition>
</template>
<script setup>
import { computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { useRoute, useRouter } from 'vue-router'
import { pause, play } from 'ionicons/icons'
import { study } from '@/utils/useStudy'

const route = useRoute(), router = useRouter()
const { timer, remaining } = study
// En Enfoque ya se ve el reloj completo
const enEnfoque = computed(() => (route.path === '/tabs/study' && (!route.query.tab || route.query.tab === 'focus')) || route.name === 'Mesa')
// Estas pantallas no tienen cabecera propia: la píldora sube
const enEstudio = computed(() => route.path === '/tabs/study' || route.path.startsWith('/tabs/tasks'))
const visible = computed(() => study.focusActive.value && !enEnfoque.value)
const clock = computed(() => `${String(Math.floor(remaining.value / 60)).padStart(2, '0')}:${String(remaining.value % 60).padStart(2, '0')}`)
const falta = computed(() => (timer.duration ? Math.max(0, Math.min(100, (remaining.value / timer.duration) * 100)) : 0))
const detalle = computed(() => [timer.status === 'paused' ? 'En pausa' : timer.phase === 'focus' ? null : 'Descanso', timer.phase === 'focus' ? (timer.taskId ? timer.activity : 'Estudio libre') : null].filter(Boolean).join(' · '))
const goToFocus = () => { const mesa = timer.session?.ends_at && localStorage.getItem('lau_mesa'); router.push(mesa ? `/tabs/study/mesa/${mesa}` : { path: '/tabs/study', query: { tab: 'focus' } }) }
function togglePause() {
  if (timer.status === 'running') void study.pause()
  else if (timer.status === 'paused') void study.resume()
  else if (timer.status === 'recovery') void study.recover()
}
</script>
<style scoped>
.pildora-zona { position: fixed; z-index: 900; left: 0; right: 0; top: calc(var(--ion-safe-area-top, 0px) + 64px); display: grid; justify-items: center; padding: 0 16px; pointer-events: none; }
.pildora-zona.on-study-screen { top: calc(var(--ion-safe-area-top, 0px) + 12px); }
.pildora { --tono: #a259f0; display: flex; align-items: center; gap: 4px; width: min(100%, 340px); padding: 6px; border-radius: 999px; background: #1c1b18; color: #edece6; box-shadow: var(--lau-sombra-3); pointer-events: auto; }
.pildora.es-descanso { --tono: #5fe486; background: #12392a; }
.pildora button { border: 0; color: inherit; font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pildora__ir { display: flex; flex: 1; align-items: center; gap: 12px; min-width: 0; min-height: 48px; padding: 0 8px 0 2px; border-radius: 999px; background: none; text-align: left; }
.pildora__ir > span { display: grid; min-width: 0; line-height: 1.2; }
.pildora b { font-family: var(--lau-titular); font-size: 1.25rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.pildora small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.9375rem; color: #c9c6ba; }
.pildora svg { width: 46px; flex: none; transform: rotate(-90deg); }
.pildora circle { fill: none; stroke: rgba(237, 236, 230, 0.2); stroke-width: 6; }
.pildora .va { stroke: var(--tono); stroke-linecap: round; }
.pildora__control { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border-radius: 50%; background: rgba(237, 236, 230, 0.14); font-size: 1.375rem; transition: transform 160ms var(--lau-asiento); }
.pildora__control:active { transform: scale(0.88); }
.pildora :focus-visible { outline: 3px solid #c79bff; outline-offset: 2px; }
.pildora-enter-active { transition: transform 460ms var(--lau-asiento), opacity 180ms ease; }
.pildora-leave-active { transition: transform 200ms ease, opacity 200ms ease; }
.pildora-enter-from, .pildora-leave-to { transform: translateY(-30px) scale(0.9); opacity: 0; }
@media (min-width: 768px) { .pildora-zona, .pildora-zona.on-study-screen { top: auto; bottom: 24px; justify-items: end; padding: 0 24px; } .pildora-enter-from, .pildora-leave-to { transform: translateY(30px) scale(0.9); } }
@media (prefers-reduced-motion: reduce) { .pildora-enter-active, .pildora-leave-active { transition: none; } }
</style>
