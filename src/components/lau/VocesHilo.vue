<template>
  <!-- Una respuesta se ve como lo que es: alguien hablando. Quien preguntó contesta desde el otro lado. -->
  <div class="voces">
    <router-link v-for="v in voces" :key="v.id" class="voz" :class="{ 'es-autor': v.user?.id === post.user?.id }" :style="{ '--globo': tonoSuave(v.user) }" :to="`/tabs/post/${post.id}?respuesta=${v.id}`" @click.stop="$emit('abrir', post)">
      <Retrato :user="v.user" :lado="lado" />
      <span class="voz__globo">
        <span class="voz__texto"><b>{{ (v.user?.name || 'Alguien').split(' ')[0] }}</b> {{ v.comentario }}</span>
        <em v-if="v.utilidades_count">Le sirvió a {{ v.utilidades_count }}</em>
      </span>
    </router-link>
  </div>
</template>

<script setup>
import Retrato from '@/components/lau/Retrato.vue'
import { tonoSuave } from '@/utils/usuario'

defineProps({ post: { type: Object, required: true }, voces: { type: Array, required: true }, lado: { type: Number, default: 32 } })
defineEmits(['abrir'])
</script>

<style scoped>
.voces { display: grid; gap: 8px; }
.voz { display: flex; align-items: flex-end; gap: 8px; max-width: 94%; color: var(--lau-tinta); text-decoration: none; }
.voz.es-autor { flex-direction: row-reverse; justify-self: end; }
.voz__globo { position: relative; min-width: 0; padding: 9px 13px 10px; border-radius: 18px 18px 18px 5px; background: var(--globo); line-height: 1.4; }
.es-autor .voz__globo { border-radius: 18px 18px 5px 18px; }
.voz__texto { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.es-autor .voz__texto { -webkit-line-clamp: 1; }
.voz b { font-weight: 700; }
/* «Me sirve» cuelga del globo, como una reacción */
.voz em { position: absolute; right: 12px; bottom: -13px; padding: 1px 9px 2px; border: 2px solid var(--lau-superficie); border-radius: 999px; background: var(--lau-util); color: var(--lau-superficie); font-style: normal; font-size: 0.8125rem; font-weight: 700; }
.voz:has(em) .voz__globo { padding-bottom: 14px; }
.voz:has(em) { margin-bottom: 9px; }
@media (hover: hover) { .voz:hover .voz__texto { text-decoration: underline; text-decoration-color: var(--lau-linea-fuerte); text-underline-offset: 3px; } }
</style>
