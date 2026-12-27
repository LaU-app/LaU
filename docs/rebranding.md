# LaU · Tu campus entre clases

> La [segunda iteración](rebranding-2.md) reemplaza lo que dice este documento sobre logo, color de marca, entrada, navegación, música, retratos y Ajustes.

Especificación del rebranding y criterios que se comprueban solos.

## Mapa de pantallas

| Ruta | Pantalla | Móvil | Escritorio |
|---|---|---|---|
| `/welcome`, `/login`, `/register`, `/university-select`, `/recuperar` | Entrada | una columna | formulario + conversación de ejemplo |
| `/tabs/tab1` | Inicio | lista | lectura 720 + contexto 280 |
| `/tabs/tab1?crear=texto\|foto\|musica\|archivo\|encuesta` | Editor | pantalla completa | diálogo con vista previa |
| `/tabs/post/:id` (`?respuesta=`, `?responder=1`) | Hilo | caja de respuesta abajo | igual, con autor y relacionados |
| `/tabs/users` (`?q=&ver=publicaciones`) | Descubrir | pestañas | con contexto |
| `/tabs/perfil/:usuario` | Ficha y aportes | ficha arriba | ficha lateral fija |
| `/tabs/chat`, `/tabs/chat/:id` | Mensajes | lista → conversación | dos paneles |
| `/tabs/notifications`, `/tabs/ajustes` | Avisos, Ajustes | | |
| `/tabs/study`, `/tabs/tasks`, `/tabs/marketplace/*` | Estudio y Marketplace | barra propia con Inicio | grupo «Tu campus» |

Las rutas anteriores (`/users`, `/settings`, `/chat/:id`, `/create-post/:tipo`, `/create-poll`…) redirigen.

## Dónde vive cada cosa

| Qué | Archivo |
|---|---|
| Color, tipografía, forma, puente con Ionic | `src/theme/tokens.css` |
| Botones, campos, grilla | `src/theme/base.css` |
| Componentes de LaU | `src/components/lau/` |
| Tema Sistema/Claro/Oscuro | `src/utils/useTema.js` + script en `index.html` |
| «Me sirve» optimista | `src/utils/useUtilidad.js`, `AccionUtil.vue` |
| Feed, borrador, publicar, chat, búsqueda | `useFeed`, `useBorrador`, `usePublicar`, `useChat`, `useBusqueda` en `src/utils/` |
| Movimiento | `src/utils/movimiento.js` |
| Recorte de fondo local | `src/utils/recorteFondo.js`, `public/recorte/` y el plugin de `vite.config.ts` |

Estudio y Marketplace conservan sus variables `--study-*`, que ahora toman valores de `tokens.css`.

## Criterios verificables

1. La posición y el foco se conservan al volver de un hilo (`recorrido.cy.ts`).
2. «Me sirve» responde al instante, resume toques rápidos y se revierte si falla (`utilidad.spec.ts`).
3. Un doble toque o reintento crea una sola publicación o mensaje (`borrador.spec.ts`, `chat.spec.ts`, `recorrido.cy.ts`).
4. El borrador de una cuenta no aparece en otra (`borrador.spec.ts`).
5. El tema se elige solo en Ajustes y se aplica antes del primer pintado (`navbar.cy.ts`).
6. Animaciones solo con `transform` y `opacity`: avatar 380 ms, piezas con 35 ms de desfase, editor 240 ms, utilidad 220 ms. Ninguna con movimiento reducido.
7. Sin violaciones WCAG A/AA de axe ni desbordes entre 320 y 1440 px.

## Retirado

Menú de cristal, Modo Ambiente, carrusel de bienvenida, iconos y fuentes por CDN, y los ajustes sin función (política de
privacidad de ejemplo, ayuda, términos y preferencias de avisos que nadie leía).
