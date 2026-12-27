# Tercera iteración: portada, avatares, rincón y movimiento

Bienvenida, acceso y registro están aprobados y no cambian: conservan sus neutros cálidos (`base.css`, `.entrada-contenido`).
El resto de la app usa los grises originales de LaU (`#F3F4F6`).

## Portada de Inicio
`GET /foro/portada` elige la conversación reciente donde participa **más gente distinta** (respuestas, «Me sirve» y likes; decae con las
horas y repetirse casi no suma). Primero mira 48 h, después 7 y 30 días. Pesos en `config/foro.php` de LaUapi.
- Los anuncios (`banners` activos, para todos o para tu universidad) son páginas de la misma portada. Uno nuevo va primero hasta que se ve.
- Se muestran las caras de quienes respondieron o dieron like. Quién marcó «Me sirve» solo se cuenta.
- La portada se actualiza sola cada 45 s; el feed, no: ahí se avisa.
- Componentes: `PortadaInicio` (carrusel), `PortadaHilo` (la conversación se arma sola una vez), `PortadaAnuncio`, `usePortada.js`.

## Avatares
Planos, de frente y por rasgos: 15 peinados, 11 colores de pelo, 7 pieles, ojos, mirada, cejas, nariz, boca, mejillas (rojas, suaves o sin rubor), pecas, barba, lentes, aretes,
accesorio, ropa, fondo y lo que flota alrededor. Son SVG generados en el momento (`utils/avatar`), sin archivos de imagen.

La construcción es fija y es lo que les da personalidad (lienzo de 1000): cara ancha y baja, casi media luna, con el mentón en 930; ojos en
forma de huevo de 142 × 94 que miran de lado; boca de menos de 110; mejillas de 68 cortadas por el contorno; orejas a la altura de los ojos;
el pelo en una sola masa que desborda el cuadro. No hay cuello: la ropa solo se asoma. El cielo va por detrás y por delante del pelo.
- La API guarda `retrato.avatar` (modelo 0 a 11, el orden es la identidad) y `retrato.rasgos`. Lo que una versión no conoce se ignora.
- Agregar una opción: sumarla en `rasgos.js` y dibujarla en `dibujo.js`. Un rasgo nuevo también va en `RetratoService::RASGOS` de LaUapi.
- La foto siempre tiene prioridad. En la ficha, los ojos son una capa aparte: siguen el dedo y parpadean. Al tocar a la persona, se ríe (`gesto`).

- La pupila mide 70 de radio mirando de lado y 40 al centro (`radioPupila`): así, de frente siempre se ve el blanco. Al seguir el dedo
  (`mirada.js`), el tamaño se calcula en cada cuadro desde donde está la pupila; animarlo aparte la dejaba negra al cruzar el centro.

## Rincón del perfil
Tapa de color, hoja levantada y la persona recortada pasando el borde. Alrededor, hasta 12 stickers o textos (`users.rincon`, posiciones en %).
- La dueña o el dueño los agrega, mueve, gira y agranda en «Decorar»; se guardan con `PUT /perfil/rincon`.
- Quien visita también los agarra, lanza y hace chocar. Eso no se guarda; «Ordenar» los devuelve. Con teclado: flechas y Enter.
- La física (`fisica.js`) duerme cuando todo está quieto. Un rincón sin decorar se arma con las `piezas` y los intereses de la persona.

## Stickers
| Pestaña | Qué trae | De dónde sale |
|---|---|---|
| Tendencia | los que más personas tienen puestos en su perfil; sin datos, no aparece | `GET /stickers` |
| LaU | 27 de la marca, siempre con el logo original calcado: neón, retro, birrete, el bus «A la U», carné de compa… | `scripts/stickers/marca.py` |
| Personajes | 16 personajes propios de línea gruesa que caminan, saludan y duermen | `amigos.py` |
| Frases | 22: «¡Qué chivo!», «+Café −Drama», «Yo sobreviví al parcial de Cálculo»… | `frases.py` |
| Emojis 3D | 56, de Fluent Emoji (MIT) | `emojis.py` |
| Collage | 24 objetos en trama de puntos, de fotos de dominio público | `collage.py` |
| Campus | los 30 de siempre | `src/utils/stickers.js` |
| Fe | 20 con el mismo patrón | `frases.py` |
| Míos | los que cada persona hace con sus fotos, hasta 30 | `CrearSticker.vue` |
| GIPHY | tendencia y búsqueda; solo con `GIPHY_API_KEY` en LaUapi | `GET /stickers/giphy` |

- **Hacer uno propio**: foto, forma (silueta, a mano, círculo, cuadro, corazón, estrella), borde y efecto. La forma queda quieta y la foto se mueve
  adentro: un dedo la corre, dos la acercan y la giran. Todo pasa en el teléfono; sube solo el resultado, sin metadatos.
- «Silueta» reconoce personas. Para objetos o mascotas está «A mano»: se rodea con el dedo.
- Las letras van como trazos: en una imagen no hay fuentes de la app.
- Los que son archivo se cargan al mirarlos. Agregar uno: sumarlo en `scripts/stickers` y correr `generar.py` (ver su `LEEME.md`).

## Movimiento
| Momento | Qué pasa | Dónde |
|---|---|---|
| Cambiar de pestaña | las pantallas se deslizan según el orden de la barra | `transicionPagina`, `fijarRumbo` |
| Abrir un hilo o un producto | nace de la tarjeta tocada; al volver se encoge hasta ella | `recordarCaja`, `data-caja` |
| Crear | se abre en círculo desde el botón; desde la caja, crece sin que salte tu avatar | `abrirEnCirculo`, `desplegar` |
| Perfil | sube la hoja, tu retrato llega desde la barra, cae el nombre y salen tus cosas | `RinconPerfil` |
| Cambiar de tema | el tema se abre en círculo y llueven stickers (los tuyos, si decoraste) | `ondaDeTema`, `lluvia` |
| Me sirve, seguir, votar, me gusta | estallido corto y número que rueda | `estallar`, `NumeroVivo` |
| Enfoque | la oscuridad sale del botón; al completar, lluvia | `inundar` |
| Carrito | la foto vuela en arco hasta el icono | `volarA` |
| Música | el disco sale de la funda y gira; el agua avanza con la canción, crece con los medios, empuja y salpica con los graves, se calma al pausar y se vacía al terminar | `TarjetaMusica`, `OndaMusica`, `olas.js`, `ritmo.js` |
| Listas | cada tarjeta llega con un resorte la primera vez que se ve | `v-asoma` |
| Pestañas y filtros | la marca viaja a lo elegido | `v-marca` |

Cada cuadro fija su escala y borra el lienzo entero: el navegador puede reiniciarlo en cualquier momento.

Las olas leen una copia del audio (`captureStream`): el sonido no pasa por ahí. En iPhone, que no la tiene, o si el servidor no permite leer la
canción, se mueven con un vaivén propio y la música suena igual.

Con movimiento reducido no hay viajes, lluvia ni flotación. `linear()` y View Transitions tienen respaldo si el navegador no los trae.
Las cifras salen de Gabarito en toda la app (`tokens.css`): el cero de Atkinson lleva una diagonal.
