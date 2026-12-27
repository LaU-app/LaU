# Stickers de LaU

`public/stickers/*.webp` y `src/utils/catalogoStickers.js` se generan con `generar.py`. Los de campus no: son SVG en
`src/utils/stickers.js`.

| Archivo | Qué hace |
| --- | --- |
| `marca.py` | Marca LaU. El logo sale de `public/LaU1.png`: no se redibuja |
| `amigos.py` | Personajes de línea gruesa, dibujo propio |
| `frases.py` | Frases y stickers de fe, dibujo propio con letras pasadas a trazos |
| `collage.py` | Fotos recortadas en trama de puntos |
| `emojis.py` | Nombres de los emojis 3D |
| `generar.py` | Borde de recorte, medidas y salida |

```bash
python -m venv /tmp/py && /tmp/py/bin/pip install fonttools opencv-python-headless numpy pillow   # y rsvg-convert en el sistema
/tmp/py/bin/python scripts/stickers/generar.py --fuentes DIR/letras --emojis DIR/emojis --fotos DIR/fotos
```

Los originales no van en el repositorio. Los ids admiten `a-z0-9`, hasta 20 caracteres: así los valida la API.
No borres un id publicado: hay perfiles que lo usan.

## Licencias

- **Emojis 3D**: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) de Microsoft, licencia MIT.
- **Letras** (Google Fonts): Shrikhand, Chango, Pacifico, Titan One, Rubik Bubbles, Bagel Fat One, Caveat Brush, Graduate,
  Rubik Dirt, Alfa Slab One, Lilita One, Righteous y Press Start 2P, licencia OFL; Yellowtail, licencia Apache 2.0.
- **Fotos del collage**: todas de dominio público o CC0, comprobadas una por una el 2026-12-26.

| Sticker | Autoría | Licencia | Original |
| --- | --- | --- | --- |
| Plátano | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Plantain-Yellow.jpg |
| Chile dulce | Evan-Amos | CC0 | https://commons.wikimedia.org/wiki/File:Red-Pepper.jpg |
| Teléfono | Unknown | CC0 | https://commons.wikimedia.org/wiki/File:Siemens_ZBSA24_antique_rotary_telephone_1920s_Nemat_Zadeh_Mohammad.jpg |
| Pompón | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Koosh-Ball-TriColor.jpg |
| Dona | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Pink-Frosted-Donut.jpg |
| Vinilo | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:12in-Vinyl-LP-Record-Angle.jpg |
| Calculadora | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Solar-calculator.jpg |
| Tijeras | Evan-amos | Public domain | https://commons.wikimedia.org/wiki/File:Large-scissors.jpg |
| Lápiz | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Number-2-pencil.jpg |
| Micrófono | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:USB-Microphone.jpg |
| Lentes | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Reading-Glasses.jpg |
| Botas | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Brown-Mens-Boots.jpg |
| Audífonos | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Sony-MDR-CD580-Headphones.jpg |
| Pie de cereza | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Cherry-Pie-Slice.jpg |
| Galleta | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Choc-Chip-Cookie.jpg |
| Limones | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Lemon-Whole-Split.jpg |
| Llave | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Standard-lock-key.jpg |
| Manzana | Evan-Amos | CC0 | https://commons.wikimedia.org/wiki/File:Honeycrisp-Apple.jpg |
| Granos de café | Evan-Amos | CC0 | https://commons.wikimedia.org/wiki/File:Coffee-Beans.jpg |
| Rosa de billetes | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Money-flower.jpg |
| Luna | NASA/JPL/USGS | Public domain | https://commons.wikimedia.org/wiki/File:Full_moon.jpeg |
| Júpiter | NASA's James Webb Space Telescope. Image processing by Judy Schmidt. | Public domain | https://commons.wikimedia.org/wiki/File:Jupiter_Showcases_Auroras,_Hazes_(NIRCam_Closeup).jpg |
| Ojo | Dzenanz | Public domain | https://commons.wikimedia.org/wiki/File:Eye_closeup.jpg |
| Radio | Daderot | CC0 | https://commons.wikimedia.org/wiki/File:Radio_receiver,_transistor,_AGA,_1960s,_TeM48048_-_Tekniska_museet_-_Stockholm,_Sweden_-_DSC01588.JPG |
