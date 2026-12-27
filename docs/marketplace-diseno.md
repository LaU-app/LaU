# Marketplace: el mercadito de la U

Cada pantalla es un puesto: toldo, mercadería colgada, etiquetas de papel y alguien atendiendo.
Usa los tokens de `tokens.css` y las herramientas de `movimiento.js`, `escenas.js` y `particulas.js`. No depende de `study.css`.

## Reglas

- **Un acento por puesto.** El toldo toma el color de la categoría (`utils/mercado/piezas.ts`) o el de la tapa del rincón de quien vende. Los botones de acción siguen en morado LaU.
- **La foto manda.** La tarjeta no tiene caja: foto, precio en papel ladeado (`PrecioPapel`), corazón y «+». El ángulo de la etiqueta sale del id, así siempre es el mismo.
- **Ritmo.** Con dos columnas hay una foto ancha cada cinco; con tres, una de 2 × 2 que cambia de lado.
- **La gente se ve.** `FachadaTienda`, `PreguntaVendedor` y el próximo encuentro usan `RetratoFicha`.
- **Papel de caja** (`ReciboMercado`) solo para totales.

## Piezas propias (`src/components/marketplace`)

| Pieza | Para qué |
| --- | --- |
| `ToldoMercado`, `ColgadosMercado` | Tela que cae y se mece; stickers que cuelgan y se empujan |
| `FiltrosMercado` | Orden, precio con barras, estado y campus. Hoja en el teléfono, columna fija desde 1300 px |
| `GaleriaProducto` | Fotos que se deslizan, con miniaturas y flechas del teclado |
| `LineaPedido`, `TarjetaPedido`, `CuandoYDonde` | Apartado → encuentro → entregado; lugar y hora editables |
| `SemanasVenta`, `MisPublicaciones` | Ocho semanas entregadas; existencias, pausa, edición y borrado |
| `VistaPrevia` | La tarjeta armándose mientras se publica |

## Datos

- **Favoritos:** tabla `product_favorites` (cuenta + producto). Son privados: quien vende ve cuántos, nunca quién.
- **Conteos:** `GET marketplace/products/facets` cuenta cada grupo sin su propio filtro. Los tramos de precio están en `PASOS` (`filtros.ts`) y en `PRICE_STEPS` (`ProductController`): si cambia uno, cambia el otro.
- **Vistos hace poco:** solo en el teléfono (`lau-vistos:{cuenta}`).
- **Apartar:** el identificador del intento se conserva si falla la red, así un reintento no duplica el apartado.

## Ojo con

- `marketplace.css` termina con reglas que usa solo el panel del equipo (`views/admin`). No borrarlas.
- Sin clave de Google Maps, `/marketplace/mapa` muestra la calle de campus en lugar del mapa.
- Las clases `.product-card`, `.market-fab`, `.sheet-*`, `.photo-*` y `.category-chips` las usa `marketplace-publish.cy.ts`.
