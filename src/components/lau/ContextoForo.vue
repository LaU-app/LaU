<template>
  <aside v-if="cabeContexto" class="contexto" aria-label="Más del foro">
    <div class="contexto__fijo">
      <section v-if="datos?.sin_respuesta?.length"><h2 class="lau-seccion">Esperan respuesta</h2>
        <ul><li v-for="p in datos.sin_respuesta" :key="p.id"><router-link :to="`/tabs/post/${p.id}?responder=1`"><Retrato :user="p.user" :lado="32" /><span><b>{{ encabezado(p).titulo || encabezado(p).extracto }}</b><small>{{ [p.materia, hace(p.created_at)].filter(Boolean).join(' · ') }}</small></span></router-link></li></ul>
      </section>
      <section v-if="datos?.recursos?.length"><h2 class="lau-seccion">Recursos</h2>
        <ul><li v-for="p in datos.recursos" :key="p.id"><router-link :to="`/tabs/post/${p.id}`"><span class="contexto__tipo" aria-hidden="true">{{ extension(p.archivo) }}</span><span><b>{{ encabezado(p).titulo || nombreArchivo(p.archivo) }}</b><small>{{ p.user?.name }}<template v-if="p.utilidades_count"> · Le sirvió a {{ p.utilidades_count }}</template></small></span></router-link></li></ul>
      </section>
      <section v-if="datos?.materias?.length"><h2 class="lau-seccion">Materias</h2>
        <div class="contexto__materias"><button v-for="m in datos.materias.slice(0, 8)" :key="m.nombre" type="button" @click="$emit('materia', m.nombre)">{{ m.nombre }} <span>{{ m.hilos }}<span class="solo-lector"> hilos</span></span></button></div>
      </section>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import Retrato from './Retrato.vue'
import { useFeed } from '@/utils/useFeed'
import { useTamano } from '@/utils/useTamano'
import { encabezado, extension, hace, nombreArchivo } from '@/utils/formato'

defineEmits(['materia'])
const { cabeContexto } = useTamano()
const { estado } = useFeed()
const datos = computed(() => estado.contexto)
</script>

<style scoped>
.contexto__fijo { position: sticky; top: 24px; display: grid; gap: 28px; }
ul { display: grid; gap: 4px; margin: 10px -8px 0; padding: 0; list-style: none; }
a { display: flex; gap: 10px; padding: 8px; border-radius: var(--lau-r-1); color: var(--lau-tinta); text-decoration: none; line-height: 1.35; }
a > span:last-child { min-width: 0; }
b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-weight: 600; font-size: 0.9375rem; overflow-wrap: anywhere; }
small { color: var(--lau-tinta-3); font-size: 0.875rem; }
.contexto__tipo { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 9px; background: var(--lau-archivo-suave); color: var(--lau-archivo-texto); font-size: 0.6875rem; font-weight: 750; }
.contexto__materias { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.contexto__materias button { min-height: 36px; padding: 4px 12px; border: 1px solid var(--lau-linea); border-radius: 999px; background: var(--lau-superficie); color: var(--lau-tinta-2); font-size: 0.9375rem; font-weight: 600; cursor: pointer; }
.contexto__materias button > span { color: var(--lau-tinta-3); font-weight: 400; }
@media (hover: hover) { a:hover { background: var(--lau-superficie-2); } .contexto__materias button:hover { border-color: var(--lau-accion); color: var(--lau-accion); } }
</style>
