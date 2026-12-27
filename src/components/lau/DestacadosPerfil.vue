<template>
  <section v-if="aportes.length" class="destacados" aria-labelledby="titulo-destacados">
    <h2 id="titulo-destacados" class="lau-seccion">Lo que más ha servido</h2>
    <!-- Composición asimétrica; el orden del documento es el de lectura: del que más sirvió al que menos -->
    <ol :class="`son-${Math.min(aportes.length, 4)}`">
      <li v-for="a in aportes" :key="`${a.clase}${a.id}`">
        <router-link :to="a.clase === 'respuesta' ? `/tabs/post/${a.post_id}?respuesta=${a.id}` : `/tabs/post/${a.post_id}`" :class="`es-${a.clase} es-${a.tipo}`">
          <img v-if="a.imagen_mini_url" :src="getFullImageUrl(a.imagen_mini_url)" alt="" loading="lazy" />
          <span class="destacados__clase">{{ a.clase === 'respuesta' ? 'Respondió' : { imagen: 'Foto', archivo: 'Recurso', musica: 'Música' }[a.tipo] ?? 'Hilo' }}<template v-if="a.materia"> · {{ a.materia }}</template></span>
          <strong>{{ a.clase === 'respuesta' ? a.extracto : a.titulo }}</strong>
          <span v-if="a.clase === 'respuesta'" class="destacados__de">En «{{ a.titulo }}»</span>
          <em>Le sirvió a {{ a.utilidades_count }}</em>
        </router-link>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { getFullImageUrl } from '@/utils/imageUtils'
defineProps({ aportes: { type: Array, default: () => [] } })
</script>

<style scoped>
ol { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin: 14px 0 0; padding: 0; list-style: none; }
li { grid-column: span 3; display: grid; }
li:first-child { grid-column: 1 / -1; }
.son-3 li:nth-child(2), .son-4 li:nth-child(2) { grid-column: span 3; margin-top: 10px; }
.son-2 li:nth-child(2) { grid-column: 2 / -1; }
.son-4 li:nth-child(4) { grid-column: 1 / span 5; }
a { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border: 1px solid var(--lau-linea); border-radius: var(--lau-r-2); background: var(--lau-superficie); color: var(--lau-tinta); text-decoration: none; line-height: 1.38; transition: transform 180ms var(--lau-curva); }
a.es-respuesta { border-color: transparent; background: var(--lau-util-suave); }
img { width: calc(100% + 32px); max-width: none; margin: -14px -16px 6px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: calc(var(--lau-r-2) - 1px) calc(var(--lau-r-2) - 1px) 0 0; }
strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; font-weight: 600; overflow-wrap: anywhere; }
li:first-child strong { font-size: 1.0625rem; }
.destacados__clase, .destacados__de { font-size: 0.875rem; color: var(--lau-tinta-2); }
.destacados__de { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden; }
em { margin-top: auto; padding-top: 4px; font-style: normal; font-weight: 650; font-size: 0.9375rem; color: var(--lau-util); }
@media (hover: hover) { a:hover { transform: translateY(-3px) rotate(-0.4deg); } li:nth-child(even) a:hover { transform: translateY(-3px) rotate(0.5deg); } }
</style>
