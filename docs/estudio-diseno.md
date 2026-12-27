# Estudio: diseño y funcionamiento

Enfoque, Tareas, Progreso y Ranking. Iteración 5 (diciembre de 2026).

## La idea

- **Enfoque es una escena.** Hay un cielo con la hora real de El Salvador, el reloj está apoyado en la mesa y tu avatar se asoma por detrás. En marcha todo se apaga (`#1c1b18`, la oscuridad nace del botón) y quedan el aro morado y el tiempo. El descanso cambia de lugar: verde con nubes el corto, atardecer con volcán el largo.
- **El tiempo es lo primero que se lee.** Va en `Reloj LaU`, de ancho fijo y sin ceros con diagonal. Hay un acento por estado: en reposo el botón, corriendo el aro.
- **El avatar cuenta en qué estás.** Se concentra, espera en pausa, festeja al terminar y duerme en el descanso; se pone audífonos si hay sonido. Son gestos de `RetratoFicha` (`gesto`): no cambian el avatar guardado ni afectan a quien usa foto.
- **Un bloque es un tomate** en toda la sección (`TomateCiclo`): vacío, llenándose o terminado.
- Cada pantalla tiene su color de portada: cielo en Enfoque, amarillo en Tareas, naranja o gris en Progreso según la racha, morado profundo en Ranking.

## Dónde está cada cosa

| Qué | Archivo |
| --- | --- |
| Estilos y colores propios (`.estudio`, `es-*`) | `src/components/study/estudio.css` |
| Motor del temporizador | `src/utils/useStudy.ts`, `studyTimer.ts` |
| Sonidos, timbre, avisos web, lo de hoy, fechas de tareas | `src/utils/estudio/` |
| Clases `study-*` que comparten el Marketplace y el panel | `src/theme/study.css` (Estudio ya no las usa) |

## Reglas del temporizador

- El servidor tiene la sesión; el dispositivo guarda los intervalos reales y los manda al cerrar el bloque. Las pausas y los descansos nunca suman.
- **Varias pestañas** comparten el estado con `BroadcastChannel`. Antes cada una corría por su cuenta: pausar en una no detenía la otra y al final se guardaba tiempo que no se había estudiado.
- Los ciclos se conservan al cambiar de tarea y empiezan de nuevo tras tres horas sin estudiar.
- El dial guarda `focus_minutes` (de 5 a 120, de 5 en 5; una vuelta es una hora). Los otros tiempos están en «Tu ritmo».
- En la web, un worker despierta la página a la hora exacta aunque la pestaña esté oculta. Suena el timbre y, con permiso, sale un aviso; una sola pestaña avisa. En Android siguen las notificaciones locales.

- Una sesión con `ends_at` es el bloque de una mesa: termina a la hora de todos y no abre un descanso propio.
- Cerrar una sesión sin tiempo contado la cancela: la API rechaza un cierre vacío y quedaba «en curso» para siempre.

## Frases

`FraseEstudio`: una por bloque, justo debajo del reloj. En la mesa, todos leen la misma (`quoteFor` elige según el bloque). Al tocarla sale otra.

## Estudiar con amigos: la mesa

El reloj es la mesa. La gente se asoma alrededor, cada quien con su retrato, y quien mira queda al centro. Detrás está el maquilishuat, el árbol
nacional: abre una flor cada cuatro minutos sumados entre todos, y en el descanso caen pétalos. En el bloque todo se apaga y no hay frases, solo gestos;
en el descanso se puede hablar. Contratos: `../LaUapi/docs/mesas.md`.

| Qué | Archivo |
| --- | --- |
| La mesa donde estás: canal, latidos, acciones | `utils/mesa/useMesa.ts` |
| Cuándo empieza o cierra tu temporizador (decisión pura) | `utils/mesa/cronometro.ts` |
| Fase, hora del servidor, lugares, árbol, estado de cada quien (puros) | `utils/mesa/{reloj,horaServidor,asientos,arbol,estado}.ts` |
| HTTP y canal | `services/mesasService.ts`, `services/mesaRealtime.ts` |
| Pantalla `/tabs/study/mesa/:codigo` y sus piezas | `views/MesaView.vue`, `components/study/mesa/` |

- `useStudy` no sabe de mesas: solo que una sesión puede tener fin fijo. La mesa usa el temporizador, no al revés.
- Un gesto nuevo va en `utils/mesa/gestos.ts` y en `config/mesas.php` de LaUapi.

## Sonidos de ambiente

Lluvia, cafetería y ruido marrón se calculan en el dispositivo la primera vez (menos de 1 s en la computadora de desarrollo) y se repiten en bucle. Vienen apagados. Callan en pausas, descansos y mientras suena la música de LaU; al quedar en silencio se suspende la salida de audio.

## API

- `GET /pomodoro/calendar?weeks=4..53`: segundos por día y lo más estudiado en 30 días.
- `GET /pomodoro/now`: `{ others }`, cuántas personas más tienen un bloque en marcha. Es solo un número: no dice quiénes. Un bloque abandonado deja de contar diez minutos después de cuando debía terminar.
- `PUT /pomodoro/preferences` acepta `daily_goal_minutes` (10 a 720; 50 por defecto).
- `GET /tasks`: `sort_by=agenda` y `status=open|closed`.
- Migraciones: `2026_12_27_000101` (meta diaria) y `2026_12_27_000102` (índice para contar sesiones en marcha). Las dos se pueden revertir.
