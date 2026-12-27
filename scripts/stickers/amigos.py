"""Amigos LaU: personajes de línea gruesa que caminan. Brazos y piernas son tubos: trazo negro grueso y encima uno amarillo."""
from math import cos, sin, pi

NEGRO, AMARILLO = '#0d0b12', '#ffd535'
G = 12  # grosor de la línea


def tubo(d, ancho=20):
    return (d, ancho)


def tubos(lista):
    if not lista:
        return ''
    n = ''.join(f'<path d="{d}" stroke-width="{a + 2 * G}"/>' for d, a in lista)
    y = ''.join(f'<path d="{d}" stroke-width="{a}"/>' for d, a in lista)
    return f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="{NEGRO}">{n}</g><g stroke="{AMARILLO}">{y}</g></g>'


def media(x1, y1, x2, y2):  # la parte negra de la pierna, pegada al cuerpo
    return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{NEGRO}" stroke-width="{20 + 2 * G}" fill="none"/>'


PATAS = {
    'camina': ([tubo('M178 262L156 312L118 304'), tubo('M224 262L236 334L196 338')], media(180, 256, 172, 278) + media(223, 256, 227, 280)),
    'patea': ([tubo('M176 262L176 336L140 338'), tubo('M222 260L262 296L292 268')], media(176, 256, 176, 282) + media(218, 256, 236, 272)),
    'parado': ([tubo('M172 262L172 336L134 338'), tubo('M228 262L228 336L266 338')], media(172, 256, 172, 284) + media(228, 256, 228, 284)),
    'sentado': ([tubo('M170 300L112 330L92 290', 24), tubo('M230 300L288 330L308 290', 24)], media(176, 296, 150, 310) + media(224, 296, 250, 310)),
    'corre': ([tubo('M176 262L128 292L104 262'), tubo('M224 260L262 312L306 304')], media(178, 256, 158, 270) + media(222, 256, 236, 276)),
}


def mano(x, y, giro, dedos=4):
    """Mano abierta al final del brazo; giro en grados, 0 = dedos hacia arriba"""
    L = []
    abre = [-46, -16, 14, 44] if dedos == 4 else [-15, 15]
    for g in abre:
        a = (g + giro - 90) * pi / 180
        r = 34 if dedos == 4 else 44
        L.append(tubo(f'M{x} {y}L{x + r * cos(a):.0f} {y + r * sin(a):.0f}', 9))
    if dedos == 2:  # los otros dos, doblados
        a = (giro + 90) * pi / 180
        L.append(tubo(f'M{x - 14 * cos(a):.0f} {y + 2 - 14 * sin(a):.0f}l1 -8', 9))
        L.append(tubo(f'M{x + 14 * cos(a):.0f} {y + 2 + 14 * sin(a):.0f}l1 -8', 9))
    return L


BRAZOS = {
    None: [],
    'saluda': [tubo('M262 190L322 132', 18)] + mano(326, 128, 34),
    'arriba': [tubo('M128 190L74 128', 18), tubo('M272 190L326 128', 18)] + mano(70, 124, -34) + mano(330, 124, 34),
    'paz': [tubo('M262 176L286 104', 18)] + mano(288, 98, 10, 2),
    'abrazo': [tubo('M124 206L78 184', 18), tubo('M276 206L322 184', 18)] + mano(74, 182, -72) + mano(326, 182, 72),
}


def cara(x, y, tipo='feliz', e=1.0):
    o = lambda dx, dy=0, r=7: f'<circle cx="{x + dx * e:.1f}" cy="{y + dy * e:.1f}" r="{r * e:.1f}" fill="{NEGRO}"/>'
    t = lambda d, g=9: f'<path d="{d}" fill="none" stroke="{NEGRO}" stroke-width="{g * e:.1f}" stroke-linecap="round" stroke-linejoin="round" transform="translate({x} {y}) scale({e})"/>'
    if tipo == 'feliz':
        return o(-22) + o(22) + t('M-13 16Q-12 34 0 34Q12 34 13 16')
    if tipo == 'dormido':
        return t('M-36 0h20M16 0h20') + t('M-12 18Q0 34 12 18')
    if tipo == 'grito':
        return o(-20, -6) + o(20, -6) + f'<ellipse cx="{x}" cy="{y + 26 * e}" rx="{17 * e}" ry="{20 * e}" fill="{NEGRO}"/>'
    if tipo == 'lengua':
        return o(-22) + o(22) + t('M-18 16Q0 32 18 16') + f'<path d="M2 24v12a9 9 0 0 0 18 -2v-14z" fill="#ff5c8a" stroke="{NEGRO}" stroke-width="7" stroke-linejoin="round" transform="translate({x} {y}) scale({e})"/>'
    if tipo == 'guino':
        return o(-22) + t('M12 0h22') + t('M-16 16Q0 36 18 14')
    if tipo == 'preocupado':
        return o(-20) + o(20) + t('M-16 32q8 -12 16 0t16 0') + t('M-32 -16l16 -6M32 -16l-16 -6', 7)
    raise ValueError(tipo)


def amigo(cuerpo, patas='camina', brazos=None, rostro=(200, 176, 'feliz'), detras='', encima='', sombra=(200, 360, 104), delante=True, y=0):
    p, medias = PATAS[patas] if patas else ([], '')
    b = BRAZOS[brazos]
    forma = f'<path d="{cuerpo}" fill="{AMARILLO}" stroke="{NEGRO}" stroke-width="{G}" stroke-linejoin="round"/>'
    s = f'<ellipse cx="{sombra[0]}" cy="{sombra[1]}" rx="{sombra[2]}" ry="11" fill="{NEGRO}"/>'
    dibujo = s + tubos(p) + medias + ('' if delante else tubos(b)) + f'<g transform="translate(0 {y})">' + detras + forma + encima + cara(*rostro) + '</g>' + (tubos(b) if delante else '')
    # El borde es el mismo amarillo, como un sticker recortado con aire
    todo = p + b
    borde = ''.join(f'<path d="{d}" stroke-width="{a + 2 * G + 34}" fill="none"/>' for d, a in todo)
    borde += f'<path d="{cuerpo}" stroke-width="{G + 36}" transform="translate(0 {y})"/><ellipse cx="{sombra[0]}" cy="{sombra[1]}" rx="{sombra[2]}" ry="11" stroke-width="34"/>'
    return f'<g stroke="{AMARILLO}" fill="{AMARILLO}" stroke-linecap="round" stroke-linejoin="round">{borde}{{BORDE}}</g>{dibujo}'


L = lambda d, g=9: f'<path d="{d}" fill="none" stroke="{NEGRO}" stroke-width="{g}" stroke-linecap="round" stroke-linejoin="round"/>'
F = lambda d, c=NEGRO, g=0: f'<path d="{d}" fill="{c}"' + (f' stroke="{NEGRO}" stroke-width="{g}" stroke-linejoin="round"' if g else '') + '/>'
B = lambda d, g=36: f'<path d="{d}" stroke-width="{g}"/>'


def estrella(cx, cy, r, n=5, dentro=0.52):
    P = []
    for i in range(n * 2):
        a = i * pi / n - pi / 2
        k = r if i % 2 == 0 else r * dentro
        P.append((cx + k * cos(a), cy + k * sin(a)))
    # puntas redondeadas: curva cuadrática por los puntos medios
    d = ''
    N = len(P)
    for i in range(N):
        ax, ay = P[i - 1]; bx, by = P[i]; cx_, cy_ = P[(i + 1) % N]
        s = 0.72 if i % 2 == 0 else 0.86
        x1, y1 = ax + (bx - ax) * s, ay + (by - ay) * s
        x2, y2 = cx_ + (bx - cx_) * s, cy_ + (by - cy_) * s
        d += f'{"M" if i == 0 else "L"}{x1:.1f} {y1:.1f}Q{bx:.1f} {by:.1f} {x2:.1f} {y2:.1f}'
    return d + 'Z'


AMIGOS = {
    'ampupusa': ('Pupusa', amigo('M66 190C66 118 334 118 334 190V210C334 282 66 282 66 210Z', 'camina', 'saluda', (178, 184, 'feliz'),
                                 encima=L('M66 194C66 256 334 256 334 194', 8) + F('M104 172q20 -14 38 0q-16 14 -38 0zM214 150q22 -10 40 2q-20 14 -40 -2zM252 206q18 -10 34 0q-16 13 -34 0z', '#e08a1e')), ''),
    'amlapiz': ('Lápiz', amigo('M146 270V130L200 40L254 130V270Z', 'camina', 'paz', (200, 186, 'feliz'), encima=F('M180 74L200 40L220 74Q200 86 180 74Z') + L('M146 132Q164 148 182 132Q200 148 218 132Q236 148 254 132', 9) + L('M146 244H254', 9), y=0), ''),
    'amlibro': ('Libro', amigo('M104 120Q152 96 200 124Q248 96 296 120V270Q248 248 200 274Q152 248 104 270Z', 'parado', 'arriba', (200, 186, 'feliz'), encima=L('M200 124V150M126 144q26 -10 50 0M274 144q-26 -10 -50 0', 8), delante=False), ''),
    'amcafe': ('Cafecito', amigo('M118 126H262V218Q262 276 204 276H176Q118 276 118 218Z', 'patea', None, (190, 188, 'lengua'), detras=f'<path d="M262 150h26a32 32 0 0 1 0 66h-26" fill="none" stroke="{NEGRO}" stroke-width="{G}"/>', encima=L('M156 98q-16 -18 0 -36t0 -36M200 98q-16 -18 0 -36t0 -36', 10)), B('M262 150h26a32 32 0 0 1 0 66h-26M156 98q-16 -18 0 -36t0 -36M200 98q-16 -18 0 -36t0 -36', 46)),
    'amnube': ('Nube', amigo('M118 266C66 266 60 200 108 192C100 132 176 112 200 154C230 120 296 142 288 196C340 204 332 266 284 266Z', 'parado', None, (200, 206, 'dormido'), encima=L('M300 116h26l-26 30h26M338 74h20l-20 24h20', 9)), B('M300 116h26l-26 30h26M338 74h20l-20 24h20', 40)),
    'amestrella': ('Estrella', amigo(estrella(200, 176, 132), 'camina', 'paz', (196, 176, 'guino')), ''),
    'amfoco': ('Foco', amigo('M200 60C140 60 108 104 108 150C108 196 148 208 152 250H248C252 208 292 196 292 150C292 104 260 60 200 60Z', 'corre', 'arriba', (200, 150, 'grito'), encima=L('M152 230H248', 9) + L('M200 40V18M120 62L104 44M280 62L296 44', 11)), B('M200 40V18M120 62L104 44M280 62L296 44', 44)),
    'amfantasma': ('Fantasma graduado', amigo('M112 316C132 286 122 236 122 190C122 128 158 92 200 92C242 92 278 128 278 190C278 236 268 286 296 316', None, None, (200, 178, 'feliz'), encima=L('M168 250q4 30 -8 56M192 256q2 28 -4 54M214 256q2 28 8 54M238 250q4 30 16 52', 9) + F('M200 34L96 78L200 122L304 78Z') + F('M150 104V134Q200 160 250 134V104L200 126Z') + L('M292 82V128', 8) + F('M280 126h24l6 26h-36z', '#ff6b35', 7), sombra=(204, 344, 92)), B('M200 34L96 78L200 122L304 78ZM292 82V140') + B('M112 316H296', 60)),
    'amelote': ('Elote', amigo('M200 62C150 62 138 130 140 190C142 250 166 306 200 306C234 306 258 250 260 190C262 130 250 62 200 62Z', 'sentado', None, (200, 196, 'feliz'), detras='', encima=L('M168 98h64M156 128h88M176 82v64M200 70v78M224 82v64', 7) + F('M200 318C140 318 108 262 112 208C150 220 178 262 200 318ZM200 318C260 318 292 262 288 208C250 220 222 262 200 318Z', '#7fd957', 11), sombra=(200, 352, 120)), B('M200 318C140 318 108 262 112 208C150 220 178 262 200 318ZM200 318C260 318 292 262 288 208C250 220 222 262 200 318Z')),
    'amreloj': ('Reloj apurado', amigo('M200 84A92 92 0 1 0 200 268A92 92 0 1 0 200 84Z', 'corre', 'abrazo', (200, 192, 'preocupado'), detras=F('M118 100a34 34 0 1 1 50 -32zM282 100a34 34 0 1 0 -50 -32z', AMARILLO, G) + L('M200 78V54M182 50h36', 11), encima=L('M200 104v14M126 176h14M260 176h14', 9)), B('M118 100a34 34 0 1 1 50 -32zM282 100a34 34 0 1 0 -50 -32zM200 78V54M182 50h36', 46)),
    'amcerebro': ('Cerebro quemado', amigo('M200 100C176 78 132 90 130 122C96 126 88 168 112 186C96 214 118 250 152 246C164 272 204 274 214 254C246 274 288 254 284 222C314 206 312 160 284 150C286 112 236 82 200 100Z', 'parado', None, (200, 192, 'lengua'), encima=L('M200 100q-8 22 8 36M136 128q18 2 20 20M262 124q-18 6 -14 24M118 190q16 -6 26 6M284 158q-16 2 -18 16', 8) + L('M150 66q-10 -14 2 -26M206 58q-10 -14 2 -26M258 70q-10 -14 2 -26', 9)), B('M150 66q-10 -14 2 -26M206 58q-10 -14 2 -26M258 70q-10 -14 2 -26', 42)),
    'amcorazon': ('Corazón', amigo('M200 272C130 226 92 190 96 142C100 96 168 84 200 134C232 84 300 96 304 142C308 190 270 226 200 272Z', 'camina', 'abrazo', (200, 178, 'feliz')), ''),
    'amdiez': ('Un diez', amigo('M96 128L148 92V268H104V150L84 160ZM234 92C282 92 312 128 312 180C312 232 282 268 234 268C190 268 168 232 168 180C168 128 190 92 234 92Z', 'camina', None, (238, 178, 'feliz'), encima=L('M330 96l18 -18M344 128h24M308 70l4 -24', 11)), B('M330 96l18 -18M344 128h24M308 70l4 -24', 42)),
    'amcactus': ('Cactus', amigo('M150 220V122a50 50 0 0 1 100 0V220Z', 'patea', None, (200, 150, 'dormido'), detras=F('M150 176h-22a26 26 0 0 1 -26 -26v-22a16 16 0 0 1 32 0v14h16zM250 160h22a26 26 0 0 0 26 -26v-14a16 16 0 0 0 -32 0v8h-16z', AMARILLO, G), encima=F('M122 214H278L262 276H138Z', '#ff6b35', G) + F('M200 74q-22 -10 -14 -30q14 2 14 14q0 -14 14 -14q8 20 -14 30z', '#ff5c8a', 8)), B('M150 176h-22a26 26 0 0 1 -26 -26v-22a16 16 0 0 1 32 0v14h16zM250 160h22a26 26 0 0 0 26 -26v-14a16 16 0 0 0 -32 0v8h-16zM122 214H278L262 276H138ZM200 74q-22 -10 -14 -30h28q8 20 -14 30z')),
    'ammochila': ('Mochila', amigo('M124 270V160C124 104 160 82 200 82C240 82 276 104 276 160V270Z', 'camina', 'saluda', (200, 156, 'feliz'), detras=f'<path d="M174 86V66q0 -16 26 -16t26 16v20" fill="none" stroke="{NEGRO}" stroke-width="{G}"/>', encima=F('M146 214H254V270H146Z', AMARILLO, G) + L('M186 236h28', 9)), B('M174 86V66q0 -16 26 -16t26 16v20', 46)),
    'amtorogoz': ('Torogoz', amigo('M124 178C124 118 172 88 220 96C272 104 298 146 288 196C278 246 230 272 184 262C146 254 124 222 124 178Z', 'camina', None, (222, 158, 'feliz'), detras=L('M136 226Q92 262 60 318M150 246Q112 284 96 330', 11) + F('M46 316a16 16 0 1 0 28 16zM80 332a16 16 0 1 0 30 8z', AMARILLO, 10), encima=F('M284 146L352 170L286 186Z', AMARILLO, G) + L('M286 168H330', 7) + L('M150 172Q186 176 192 220Q160 224 146 196', 9) + F('M212 102q-6 -34 -34 -40q-4 24 14 38z')), B('M136 226Q92 262 60 318M150 246Q112 284 96 330M284 146L352 170L286 186ZM212 102q-6 -34 -34 -40q-4 24 14 38z', 44)),
}


def svg(nombre):
    _, dibujo, borde = AMIGOS[nombre]
    return dibujo.replace('{BORDE}', borde)
