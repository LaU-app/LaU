# Segunda iteración: LaU vuelve a parecer LaU

Referencia: `master` (9d6d8ae), lauapp.es a 390 × 844 y 1440 × 900 (26-dic-2026) y las capturas del equipo.
Corrige a [rebranding.md](rebranding.md) en marca, color, entrada, navegación, música, retratos y Ajustes.

## Qué se conserva
Foro, «Me sirve», «Para vos», hilo, chat, borradores, ficha con retrato recortado, grilla de escritorio 220/720/280,
temas Sistema/Claro/Oscuro, tipografías de lectura y todas las correcciones de seguridad y de API.

## Qué se recupera y de dónde

| Pieza | Origen en `master` | Dónde queda |
|---|---|---|
| Logo morado y blanco | `public/LaU.png`, `LaU1.png`, `favicon.png`, `mipmap-*`, `#8100EA` | mismos archivos, sin redibujar; `LauLogo.vue` |
| Morado `#8A2BE2` | botones, indicador y registro | `--lau-marca`, `--lau-accion` |
| Foto / música / archivo / encuesta | `CreatePostCard.vue` (Tabler) | `iconosTipo.js`, `--lau-foto`, `--lau-musica`, `--lau-archivo`, `--lau-encuesta` |
| Fotos de estudiantes | Cloudinary del proyecto (`WelcomeView`, `LoginView`, `RegisterView`) | `public/entrada/*.webp`, dos anchos |
| Títulos en Righteous | Google Fonts | servida desde la app |
| Cápsula, indicador y botón de crear | `TabsPage.vue` | `BarraInferior.vue`; mismo lenguaje en `NavLateral.vue` |
| Menú de Cristal | `LiquidGlassBox`, `liquidGlass.ts`, `useGlassMode` | mismos archivos, con alternativa si no hay refracción |
| Modo Ambiente | `useAmbientMode`, `MusicPlayer`, visor de fotos | `TarjetaMusica.vue`, `FullScreenImageViewer.vue` |
| Tarjeta musical y píldora flotante | `MusicPlayer.vue`, `FloatingAudioPlayer.vue` | `TarjetaMusica.vue`, `MiniReproductor.vue`, un solo `<audio>` en `reproductor.js` |

Colores **renderizados** en producción: foto `#0054e9` (claro) y `#4d8dff` (oscuro), archivo `#2dd55b`, música `#8a2be2`, encuesta `#ff6b35`.

## Avatares para cuentas sin foto
Reemplazados en la tercera iteración: ver [rebranding-3.md](rebranding-3.md).

## El retrato cambiaba de encuadre
Causa: `RetratoFicha` aplicaba `x`, `y` y `escala`; `Retrato` (la miniatura) los ignoraba y usaba un recorte CSS fijo.
Además, comentarios, «Me gusta», seguidores, menciones, estudio y tienda no recibían `retrato` de la API, y el acceso
devolvía la cuenta sin él. Ahora `utils/encuadre.js` calcula la posición una sola vez y ficha y miniatura la comparten.
La ventana de la miniatura crece con la escala elegida, para que la cara entre completa. Si editás tu foto, tus publicaciones
ya cargadas la toman de la sesión (`personaActual`); las de otras personas, de la API.

## Ajustes: inventario

| Opción en `master` | ¿Funcionaba? | La soporta | Ahora |
|---|---|---|---|
| Apariencia (interruptor) | Sí | `useDarkMode` | Apariencia: Sistema / Claro / Oscuro |
| Modo Ambiente | Sí, en música y visor | `useAmbientMode` | Apariencia |
| Menú de Cristal (iOS) | Sí en Chromium; en iOS no refractaba | `useGlassMode` | Apariencia, con alternativa translúcida |
| Notificaciones push | Sí en el teléfono; en web fallaba | `pushNotificationsService` | Avisos; en web lleva a la bandeja |
| Preferencias por tipo de aviso | No: solo `localStorage`, nada las leía | nadie | No se muestra. Pendiente de API |
| Cambiar contraseña | No tenía acción | código por correo (`/recuperar`) | Privacidad y seguridad |
| Política de privacidad | No: `https://example.com` | sin destino real | No se muestra. Pendiente de documento |
| Descargar nueva versión | Sí (carpeta de Drive) | Drive de LaU | Actualizaciones |
| Ayuda y Soporte | No tenía acción | correo de LaU | Ayuda y soporte |
| Términos y condiciones | No tenía acción | sin destino real | No se muestra. Pendiente de documento |
| Cerrar sesión | Sí | `AuthService.logout` | Igual, con confirmación |
| Versión y build | Sí en el teléfono; en web `0.0.0` | `App.getInfo` | Teléfono: la instalada. Web: la del proyecto |

Nuevo aquí, ya soportado por la API: editar perfil, foto o avatar, y qué se ve de tus estudios.

## Movimiento
Ampliado en la tercera iteración: ver [rebranding-3.md](rebranding-3.md).

## Android
`--ion-safe-area-top` toma el alto real de la barra de estado cuando `env(safe-area-inset-top)` vale 0 (teléfonos sin muesca).
Identificador, versión, firma e iconos no cambian. El splash (`drawable*/splash.png`) usaba el logo genérico de Capacitor; ahora usa el de LaU.
El proyecto no tiene manifest ni service worker: no se instala como PWA.

## Pendiente
Política de privacidad, términos y preferencias por tipo de aviso: ver el inventario de Ajustes.
