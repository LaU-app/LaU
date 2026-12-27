"""Stickers de frases y de fe: letras convertidas a trazos, para que se vean igual en cualquier teléfono y sin cargar fuentes."""
import os
from math import cos, sin, pi, radians
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

T = '#0d0b12'
FUENTES = os.environ.get('LAU_FUENTES', 'fuentes')


class Letra:
    def __init__(self, archivo):
        self.f = TTFont(os.path.join(FUENTES, archivo))
        self.g, self.c, self.u = self.f.getGlyphSet(), self.f.getBestCmap(), self.f['head'].unitsPerEm

    def avances(self, texto, tam, aire=0):
        k = tam / self.u
        return [(self.c.get(ord(ch), '.notdef'), self.g[self.c.get(ord(ch), '.notdef')].width * k + aire) for ch in texto]

    def ancho(self, texto, tam, aire=0):
        return sum(a for _, a in self.avances(texto, tam, aire)) - aire

    def linea(self, texto, tam, x=200, y=200, aire=0, ancla='m', cabe=None, inclina=0):
        if cabe and self.ancho(texto, tam, aire) > cabe:
            tam *= cabe / self.ancho(texto, tam, aire)
        k, w = tam / self.u, self.ancho(texto, tam, aire)
        px = x - (w / 2 if ancla == 'm' else 0 if ancla == 'i' else w)
        pen = SVGPathPen(self.g, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        for n, a in self.avances(texto, tam, aire):
            self.g[n].draw(TransformPen(pen, (k, 0, k * inclina, -k, px, y)))
            px += a
        return pen.getCommands()

    def arco(self, texto, tam, cx, cy, r, centro=-90, aire=0, abajo=False):
        L = self.avances(texto, tam, aire)
        total = sum(a for _, a in L)
        pen, k, rec = SVGPathPen(self.g, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')), tam / self.u, -total / 2
        for n, a in L:
            m = rec + a / 2
            ang = radians(centro) + (m / r) * (-1 if abajo else 1)
            g = ang + (pi / 2 if not abajo else -pi / 2)
            rr = r if not abajo else r + tam * 0.72
            x, y = cx + rr * cos(ang), cy + rr * sin(ang)
            w = self.g[n].width * k / 2
            self.g[n].draw(TransformPen(pen, (k * cos(g), k * sin(g), k * sin(g), -k * cos(g), x - w * cos(g), y - w * sin(g))))
            rec += a
        return pen.getCommands()


R, CH, PA, TI, BU, BA, MA, GR, SU, AL, YE, LI = (Letra(f) for f in ['Shrikhand-Regular.ttf', 'Chango-Regular.ttf', 'Pacifico-Regular.ttf', 'TitanOne-Regular.ttf', 'RubikBubbles-Regular.ttf', 'BagelFatOne-Regular.ttf', 'CaveatBrush-Regular.ttf', 'Graduate-Regular.ttf', 'RubikDirt-Regular.ttf', 'AlfaSlabOne-Regular.ttf', 'Yellowtail-Regular.ttf', 'LilitaOne-Regular.ttf'])


def p(d, c, mas=''): return f'<path d="{d}" fill="{c}"{mas}/>'
def l(d, c, g, mas=''): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{g}" stroke-linecap="round" stroke-linejoin="round"{mas}/>'
def c(x, y, r, col, mas=''): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"{mas}/>'
def circ(x, y, r): return f'M{x - r} {y}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z'
def rect(x, y, w, h, r): return f'M{x + r} {y}h{w - 2 * r}a{r} {r} 0 0 1 {r} {r}v{h - 2 * r}a{r} {r} 0 0 1 {-r} {r}h{-(w - 2 * r)}a{r} {r} 0 0 1 {-r} {-r}v{-(h - 2 * r)}a{r} {r} 0 0 1 {r} {-r}z'


def pegar(silueta, dibujo, borde=26, giro=0):
    """`silueta` rellena los huecos de adentro; el borde blanco de afuera lo recorta generar.py siguiendo la forma real"""
    relleno = f'<path d="{silueta}" fill="#fff"/>' if silueta else ''
    return f'<g transform="rotate({giro} 200 200)">{relleno}{dibujo}</g>'


def sonrisa(x, y, r, col, tinta=T, tipo='abierta'):
    ojos = (f'<ellipse cx="{x - r * .32}" cy="{y - r * .2}" rx="{r * .11}" ry="{r * .2}" fill="{tinta}"/><ellipse cx="{x + r * .32}" cy="{y - r * .2}" rx="{r * .11}" ry="{r * .2}" fill="{tinta}"/>' if tipo == 'abierta'
            else l(f'M{x - r * .5} {y - r * .12}q{r * .2} {-r * .26} {r * .4} 0M{x + r * .1} {y - r * .12}q{r * .2} {-r * .26} {r * .4} 0', tinta, r * .1))
    return c(x, y, r, col) + ojos + l(f'M{x - r * .55} {y + r * .16}Q{x} {y + r * .92} {x + r * .55} {y + r * .16}', tinta, r * .1)


def insignia(arriba, abajo, fondo, letras, col_cara, tipo='abierta'):
    a, b = arriba, abajo
    d = TI.arco(a, 46, 200, 200, 122, -90, 2), TI.arco(b, 46, 200, 200, 122, 90, 2, True)
    cuerpo = c(200, 200, 176, fondo) + ''.join(p(x, k) for x, k in zip(d, letras)) + c(208, 208, 88, T) + sonrisa(200, 200, 88, col_cara, T, tipo)
    return pegar(circ(200, 200, 176), cuerpo)


def capas(lineas, fuente, frente, tonos, tam=110, sep=None, paso=11, cabe=330):
    """Letras retro con sombras de colores escalonadas"""
    sep = sep or tam * .86
    y0 = 200 - sep * (len(lineas) - 1) / 2 + tam * .3
    D = [fuente.linea(t, tam, 190, y0 + i * sep, cabe=cabe) for i, t in enumerate(lineas)]
    d = ''.join(D)
    n = len(tonos)
    fuera = ''.join(f'<path d="{d}" transform="translate({i * paso} {i * paso})" stroke="#fff" stroke-width="44" stroke-linejoin="round" fill="#fff"/>' for i in (0, n // 2, n))
    sombras = ''.join(f'<path d="{d}" transform="translate({i * paso} {i * paso})" fill="{tonos[i - 1]}" stroke="{tonos[i - 1]}" stroke-width="15" stroke-linejoin="round"/>' for i in range(n, 0, -1))
    return fuera + sombras + f'<path d="{d}" fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round"/>' + p(d, frente)


def tres(texto, tonos, fuente=None, tam=104):
    f = fuente or BU
    D = [f.linea(texto, tam, 200 + dx, y, cabe=330, inclina=.12) for dx, y in ((-14, 128), (0, 234), (14, 340))]
    return f'<g transform="rotate(-6 200 200)"><path d="{"".join(D)}" fill="#fff" stroke="#fff" stroke-width="34" stroke-linejoin="round"/>' + ''.join(p(d, t) for d, t in zip(D, tonos)) + '</g>'


def bloque(lineas, fuente, fondo=T, letra='#fff', tam=112, sep=None, giro=-5, cabe=310):
    """Letras blancas sobre una mancha negra que las sigue"""
    sep = sep or tam * .84
    y0 = 200 - sep * (len(lineas) - 1) / 2 + tam * .32
    d = ''.join(fuente.linea(t, tam, 200, y0 + i * sep, cabe=cabe) for i, t in enumerate(lineas))
    return f'<g transform="rotate({giro} 200 200)" stroke-linejoin="round"><path d="{d}" fill="#fff" stroke="#fff" stroke-width="74"/><path d="{d}" fill="{fondo}" stroke="{fondo}" stroke-width="44"/>{p(d, letra)}</g>'


def sello(arriba, centro, abajo, col):
    anillo = f'<circle cx="200" cy="200" r="162" fill="none" stroke="{col}" stroke-width="11"/><circle cx="200" cy="200" r="104" fill="none" stroke="{col}" stroke-width="6"/>'
    banda = p(rect(8, 154, 384, 92, 14), col) + p(rect(18, 164, 364, 72, 8), 'none', ' stroke="#fff" stroke-width="4"') + p(AL.linea(centro, 60, 200, 222, cabe=330), '#fff')
    estrellas = ''.join(l(f'M{x} {y - 9}v18M{x - 9} {y}h18M{x - 6} {y - 6}l12 12M{x + 6} {y - 6}l-12 12', col, 4) for x, y in ((160, 124), (200, 114), (240, 124), (160, 276), (200, 286), (240, 276)))
    textos = p(TI.arco(arriba, 32, 200, 200, 121, -90, 1), col) + p(TI.arco(abajo, 32, 200, 200, 121, 90, 1, True), col)
    return pegar(circ(200, 200, 168) + rect(8, 154, 384, 92, 14), c(200, 200, 168, '#fff') + anillo + estrellas + banda + textos, 22, -9)


def boleto(l1, l2, l3, papel='#e8c582', tinta='#3a2410'):
    d = 'M20 116H380V166a34 34 0 0 0 0 68V284H20V234a34 34 0 0 0 0 -68Z'
    dentro = p(d, papel) + l('M44 134H356V266H44Z', tinta, 4, ' stroke-dasharray="1 0"') + l('M306 134V266', tinta, 4, ' stroke-dasharray="2 12"')
    textos = p(R.linea(l1, 58, 176, 186, cabe=240), tinta) + p(TI.linea(l2, 28, 176, 220, 1, cabe=236), tinta) + p(MA.linea(l3, 26, 176, 252, cabe=230), tinta)
    barras = ''.join(l(f'M{322 + i * 5} 150V250', tinta, w) for i, w in enumerate((3, 1.5, 4, 2, 1.5, 3)))
    return pegar(d, dentro + textos + barras, 24, -8)


def curita(texto, col, dibujo):
    d = rect(20, 130, 360, 140, 70)
    caritas = ''.join(sonrisa(x, y, 19, '#ffd535') for x, y in ((66, 168), (62, 226), (104, 202), (338, 172), (334, 232), (296, 204)))
    centro = p(rect(122, 142, 156, 116, 12), dibujo) + l('M122 142V258M278 142V258', T, 6) + p(BA.linea(texto[0], 50, 200, 194, cabe=138), T) + p(BA.linea(texto[1], 50, 200, 240, cabe=138), T)
    return pegar(d, p(d, col) + caritas + centro + l(d, T, 8), 24, -28)


def mancha(lineas, col, tinta, tam=78):
    d = ''.join(MA.linea(t, tam, 200, 200 - (len(lineas) - 1) * 34 + i * 70 + 18, cabe=330) for i, t in enumerate(lineas))
    return f'<g stroke-linejoin="round" transform="rotate(-3 200 200)"><path d="{d}" fill="#fff" stroke="#fff" stroke-width="86"/><path d="{d}" fill="{col}" stroke="{col}" stroke-width="58"/>{p(d, tinta)}</g>'


def montanas(l1, l2):
    d = 'M30 262L112 150L148 188L212 74L262 158L296 126L370 262Z'
    nieve = l('M212 74L186 122L206 112L218 136L236 116L262 158M112 150L98 190L116 182L128 202', T, 5)
    textos = p(TI.linea(l1, 32, 200, 284, 2, cabe=300), T) + p(AL.linea(l2, 62, 200, 346, cabe=330), T)
    return pegar(d + rect(24, 256, 352, 104, 16), p(d, '#fff') + l('M30 262L112 150L148 188L212 74L262 158L296 126L370 262', T, 9) + nieve + p(rect(24, 262, 352, 96, 0), '#fff') + textos, 28)


def corazon(x, y, r): return f'M{x} {y + r * .9}C{x - r * 1.5} {y - r * .1} {x - r * .8} {y - r * 1.2} {x} {y - r * .35}C{x + r * .8} {y - r * 1.2} {x + r * 1.5} {y - r * .1} {x} {y + r * .9}Z'


def corazon_texto(lineas, col, tinta='#fff', fuente=None, tam=74, y=176):
    d = corazon(200, 196, 178)
    f = fuente or YE
    textos = ''.join(p(f.linea(t, tam, 200, y + i * tam * .9, cabe=(250, 230, 150)[min(i, 2)]), tinta) for i, t in enumerate(lineas))
    return pegar(d, p(d, col) + l('M74 158q-2 -38 34 -46', '#ffffff', 13, ' opacity=".5"') + textos)


def rayos_disco(lineas, tonos, letra=T):
    r, n = 172, 10
    sectores = ''
    for i in range(n):
        a, b = pi + i * pi / n, pi + (i + 1) * pi / n
        sectores += p(f'M200 300L{200 + 420 * cos(a):.0f} {300 + 420 * sin(a):.0f}L{200 + 420 * cos(b):.0f} {300 + 420 * sin(b):.0f}Z', tonos[i % len(tonos)])
    d = ''.join(R.linea(t, 66, 200, 188 + i * 64, cabe=270) for i, t in enumerate(lineas))
    return pegar(circ(200, 200, r), f'<clipPath id="ID"><path d="{circ(200, 200, r)}"/></clipPath><g clip-path="url(#ID)">{c(200, 200, r, tonos[0])}{sectores}</g>' + f'<path d="{d}" fill="#fff6e4" stroke="#fff6e4" stroke-width="20" stroke-linejoin="round"/>' + p(d, letra) + l(circ(200, 200, r), T, 9), 24, -6)


def margarita(x, y, r, petalo, centro, n=12, tinta=T, g=5):
    return ''.join(f'<ellipse cx="{x}" cy="{y - r * .64:.1f}" rx="{r * .2:.1f}" ry="{r * .4:.1f}" fill="{petalo}" stroke="{tinta}" stroke-width="{g}" transform="rotate({i * 360 / n:.1f} {x} {y})"/>' for i in range(n)) + c(x, y, r * .29, centro, f' stroke="{tinta}" stroke-width="{g}"')


def flor_texto(texto, petalo, centro, cinta):
    d = p(YE.linea(texto, 72, 200, 224, cabe=300), T)
    return pegar(circ(200, 200, 172), margarita(200, 200, 172, petalo, centro) + p('M26 176L374 166L366 240L34 250Z', cinta, f' stroke="{T}" stroke-width="7" stroke-linejoin="round"') + d, 30)


def hoja(x, y, g, col, e=1): return f'<path d="M0 0C10 -18 32 -20 46 -8C36 10 14 14 0 0Z" fill="{col}" stroke="{T}" stroke-width="4" transform="translate({x} {y}) rotate({g}) scale({e})"/>'


RAMO = margarita(150, 118, 46, '#fff', '#ffc93d', 10) + margarita(252, 104, 50, '#ff9cc2', '#ff6b35', 10) + margarita(202, 78, 40, '#ffd23f', '#a4501b', 10) + margarita(306, 146, 36, '#b38bff', '#ffc93d', 9) + margarita(98, 156, 34, '#ff8a57', '#fff', 9)
TALLOS = l('M150 164V240M252 154V240M202 118V240M306 182L280 240M98 190L126 240', '#17a866', 8) + hoja(120, 96, 200, '#2dd55b') + hoja(288, 70, -30, '#2dd55b') + hoja(330, 118, 0, '#2dd55b') + hoja(74, 130, 210, '#2dd55b')


def sobre(texto):
    caja = p('M50 208H350V352H50Z', '#fffdf5', f' stroke="{T}" stroke-width="9" stroke-linejoin="round"')
    solapas = l('M50 208L200 300L350 208M50 352L158 274M350 352L242 274', T, 8)
    return pegar('M120 150H290V352H100Z', TALLOS + RAMO + caja + solapas + p(YE.linea(texto, 44, 200, 338, cabe=165), T), 26)


def libro(texto):
    base = p('M200 316C160 286 90 284 40 300V228C92 212 162 216 200 246C238 216 308 212 360 228V300C310 284 240 286 200 316Z', '#fff6e4', f' stroke="{T}" stroke-width="9" stroke-linejoin="round"') + l('M200 246V316M70 246q56 -12 104 12M330 246q-56 -12 -104 12M70 270q56 -12 104 12M330 270q-56 -12 -104 12', T, 5)
    return pegar('M120 150H290V300H100Z', TALLOS + RAMO + base + (p(R.linea(texto, 46, 200, 372, cabe=300), T) if texto else ''), 26)


def arcoiris(texto, tonos):
    d = 'M60 268V200a140 140 0 0 1 280 0V268Z'
    aros = ''.join(l(f'M{74 + i * 24} 268V200a{126 - i * 24} {126 - i * 24} 0 0 1 {252 - i * 48} 0V268', t, 21) for i, t in enumerate(tonos))
    t = YE.linea(texto, 64, 200, 336, cabe=290)
    return pegar(d + rect(60, 262, 280, 94, 20), aros + p(t, '#6b6580'), 30)


def masmenos(a, b, t1, t2):
    f = lambda y, col: p(f'M38 {y}C90 {y - 14} 300 {y - 10} 362 {y - 2}C370 {y + 34} 366 {y + 66} 354 {y + 82}C280 {y + 92} 110 {y + 88} 44 {y + 84}C30 {y + 54} 32 {y + 22} 38 {y}Z', col)
    return pegar('M34 92H366V312H34Z', f(108, t1) + f(214, t2) + p(PA.linea('+ ' + a, 66, 200, 174, cabe=290), T) + p(PA.linea('\u2212 ' + b, 66, 200, 280, cabe=290), T), 30, -4)


def equipo(arriba, abajo, col):
    d2 = GR.linea(abajo, 92, 200, 282, 2, cabe=330)
    return pegar(rect(92, 92, 216, 84, 14) + rect(36, 190, 328, 112, 18), p(rect(92, 92, 216, 84, 14), col) + p(rect(101, 101, 198, 66, 9), 'none', ' stroke="#fff" stroke-width="5"') + p(GR.linea(arriba, 54, 200, 154, 2, cabe=180), '#fff') + f'<path d="{d2}" fill="#fff" stroke="{col}" stroke-width="22" stroke-linejoin="round"/><path d="{d2}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>' + p(d2, col), 26, -5)


def gastado(lineas, tonos):
    D = [SU.linea(t, 116, 200, 138 + i * 98, cabe=330) for i, t in enumerate(lineas)]
    return pegar(rect(26, 44, 348, 312, 26), p(rect(26, 44, 348, 312, 26), '#fff') + ''.join(p(d, t) for d, t in zip(D, tonos)), 20, 4)


def mariposa(a, b):
    ala = 'M194 190C150 90 60 70 46 128C36 176 84 212 186 210C110 220 78 268 104 306C134 340 184 300 196 226Z'
    otra = 'M206 190C250 90 340 70 354 128C364 176 316 212 214 210C290 220 322 268 296 306C266 340 216 300 204 226Z'
    venas = l('M190 200L82 130M188 206L70 176M190 218L118 292M210 200L318 130M212 206L330 176M210 218L282 292', T, 4)
    puntos = ''.join(c(x, y, 6, '#fff') for x, y in ((62, 128), (74, 106), (60, 154), (338, 128), (326, 106), (340, 154), (112, 304), (288, 304)))
    return pegar(ala + otra, p(ala, a, f' stroke="{T}" stroke-width="8" stroke-linejoin="round"') + p(otra, a, f' stroke="{T}" stroke-width="8" stroke-linejoin="round"') + p('M186 196C150 130 96 104 78 130C70 158 110 186 186 196ZM214 196C250 130 304 104 322 130C330 158 290 186 214 196Z', b) + venas + puntos + p('M200 150C188 150 186 176 188 210C190 250 196 276 200 276C204 276 210 250 212 210C214 176 212 150 200 150Z', T) + l('M196 156Q186 116 160 100M204 156Q214 116 240 100', T, 6), 24)


FUEGO = 'M206 34C216 92 292 122 300 214C306 292 256 356 196 356C132 356 88 306 94 238C98 192 126 172 136 130C154 146 164 164 166 186C190 146 210 92 206 34Z'
def fuego(texto=None):
    return pegar(FUEGO, p(FUEGO, '#ff5a1f') + p('M206 128C214 170 262 190 264 250C266 306 236 342 198 342C156 342 124 308 130 262C134 236 150 226 156 200C170 212 178 224 180 240C196 210 206 170 206 128Z', '#ff9a1f') + p('M200 222C204 248 230 258 230 292C230 324 214 338 196 338C174 338 160 320 164 296C168 280 178 276 182 262C190 268 192 276 194 284C200 264 202 242 200 222Z', '#ffe14d') + (p(R.linea(texto, 60, 200, 318, cabe=190), T) if texto else ''), 26)


def corona():
    d = 'M52 136L120 196L160 96L200 184L240 96L280 196L348 136L322 300H78Z'
    joyas = c(120, 264, 13, '#ff3d6e') + c(200, 264, 16, '#0054e9') + c(280, 264, 13, '#ff3d6e')
    return pegar(d, p(d, '#ffc21a', f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + p('M78 300L70 236H330L322 300Z', '#e89a00', f' stroke="{T}" stroke-width="9" stroke-linejoin="round"') + ''.join(c(x, y, 16, '#fff2b0', f' stroke="{T}" stroke-width="8"') for x, y in ((52, 128), (160, 88), (240, 88), (348, 128))) + joyas, 26, -6)


def paloma():
    cuerpo = 'M60 128C96 112 128 130 150 162C150 110 186 62 236 44C232 92 244 126 226 164C262 150 300 156 318 184L352 196L320 210C300 258 246 282 192 276C160 292 124 296 86 288C108 274 118 256 118 238C86 220 62 176 60 128Z'
    rama = l('M352 200Q372 232 356 280', '#2b6b3f', 7) + hoja(364, 222, -20, '#5dbb63', .8) + hoja(366, 246, 40, '#5dbb63', .8) + hoja(354, 238, 160, '#5dbb63', .8) + hoja(356, 266, 150, '#5dbb63', .8)
    return pegar(cuerpo, rama + p(cuerpo, '#fff', f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + l('M150 162Q176 196 226 164M172 128q22 14 52 0M190 92q14 10 36 4M118 238q30 10 62 -8M82 156q26 34 60 46', T, 6) + c(296, 184, 6, T), 26)


def cruz_flores():
    d = rect(172, 40, 56, 320, 14) + rect(96, 112, 208, 56, 14)
    return pegar(d, p(d, '#c98236', f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + p(rect(176, 44, 48, 312, 10) + rect(100, 116, 200, 48, 10), '#d99a5b') + l('M190 70v60M210 200v60M124 134h40M240 148h40', '#a3632a', 5) + hoja(86, 262, 200, '#2dd55b', 1.2) + hoja(300, 262, -20, '#2dd55b', 1.2) + hoja(160, 236, -60, '#2dd55b') + hoja(236, 240, -120, '#2dd55b') + margarita(134, 294, 52, '#fff', '#ffc93d', 11) + margarita(260, 292, 50, '#ff9cc2', '#ffc93d', 11) + margarita(198, 322, 42, '#69abff', '#ffd23f', 10), 26)


def pez(texto):
    d = 'M40 200C100 100 240 96 330 262M40 200C100 300 240 304 330 138'
    return pegar('M30 90H350V310H30Z', p(rect(24, 96, 340, 208, 60), '#0f8b8d') + l(d, '#fff', 17) + p(BA.linea(texto, 62, 178, 222, cabe=190), '#fff'), 26, -5)


FRASES = {
    'frtodobien': ('Todo va a salir bien', insignia('TODO VA A', 'SALIR BIEN', '#fdeedd', ('#e2662b', '#2a8c82'), '#ffd535')),
    'frdale': ('Dale, dale, dale', tres('¡DALE!', ('#8a2be2', '#b38bff', '#dcc8ff'))),
    'frquechivo': ('¡Qué chivo!', capas(['¡Qué', 'chivo!'], R, '#e2542b', ['#f2a65a', '#ffe0a3', '#7fd6cf', '#2aa7b8'], 132)),
    'frcafedrama': ('+Café −Drama', masmenos('Café', 'Drama', '#ffc04d', '#ff8fb3')),
    'frdesvelo': ('Team desvelo', equipo('TEAM', 'DESVELO', '#0a7a3f')),
    'frparcial': ('Parcial sobrevivido', sello('YO SOBREVIVÍ', 'AL PARCIAL', 'DE CÁLCULO', '#e0252f')),
    'frsiesta': ('Vale por una siesta', boleto('Vale por', 'UNA SIESTA', 'sin culpa y sin alarma')),
    'frsanasana': ('Sana, sana', curita(('sana', 'sana'), '#f7a8e0', '#ffd6f2')),
    'frrespira': ('Respirá', flor_texto('Respirá', '#bfe0ff', '#ffc93d', '#fffdf5')),
    'frunpaso': ('Un día a la vez', montanas('UN DÍA', 'A LA VEZ')),
    'frcabal': ('¡Cabal!', bloque(['¡cabal!'], TI, tam=128, giro=-7)),
    'frvayapues': ('Vaya pues', bloque(['vaya', 'pues'], BA, '#0054e9', tam=132)),
    'frquerer': ('Te quiero, pero hay parcial', corazon_texto(['Te quiero', 'pero tengo', 'parcial'], '#ff4f7b', '#fff', YE, 66, 166)),
    'frmodoestudio': ('Modo estudio', rayos_disco(['Modo', 'estudio'], ['#f28c5e', '#f7c59f', '#8f6bb8', '#d96f8c'])),
    'frhacelo': ('Hacelo con miedo', mancha(['hacelo aunque', 'te dé miedo'], '#a5e6d2', '#0b7d6b')),
    'frcarta': ('Para vos', sobre('para vos')),
    'frmariposa': ('Mariposa', mariposa('#ff9d6e', '#ffd3a8')),
    'frfuego': ('Fuego', fuego()),
    'frcorona': ('Corona', corona()),
    'frnovoy': ('No voy a llorar', gastado(['NO VOY A', 'LLORAR', '(mucho)'], (T, '#e04f7a', '#5b4bb5'))),
    'frpuroestres': ('Puro estrés', tres('estrés', ('#e0252f', '#ff6b6b', '#ffb3b3'), CH, 100)),
    'frlibro': ('Florecer estudiando', libro('')),
}
FE = {
    'fealegre': ('Tengo un Dios alegre', insignia('TENGO UN', 'DIOS ALEGRE', '#fdeedd', ('#2a8c82', '#e2662b'), '#ff9cc2')),
    'fesobretodo': ('Amar a Dios sobre todo', insignia('AMAR A DIOS', 'SOBRE TODO', '#e8edf2', ('#7f97ad', '#7f97ad'), '#f2b63c', 'cerrada')),
    'feamen': ('Amén, amén, amén', tres('AMÉN', ('#a44bd0', '#c9bdf5', '#f3bdf7'))),
    'fediosesamor': ('Dios es amor', corazon_texto(['Dios es', 'amor'], '#e8372c', '#fff', R, 86, 180)),
    'femiedo': ('+Fe −Miedo', masmenos('Fe', 'Miedo', '#3ec6bd', '#2ea8ea')),
    'fepaloma': ('Paloma', paloma()),
    'fearco': ('Génesis 9:13', arcoiris('Génesis 9:13', ('#f6b5a7', '#f9d5a7', '#f7ecb0', '#bfe5d0', '#c9cff0'))),
    'femontanas': ('La fe mueve montañas', montanas('LA FE MUEVE', 'MONTAÑAS')),
    'fegracia': ('Gracia sobre gracia', gastado(['GRACIA', 'SOBRE', 'GRACIA'], ('#2b2b33', '#e85f8d', '#4b3f72'))),
    'fejesus': ('Jesús', capas(['JESÚS'], R, '#e2542b', ['#f2a65a', '#ffe0a3', '#7fd6cf', '#2aa7b8'], 150)),
    'feora': ('Orá antes de preocuparte', mancha(['orá antes de', 'preocuparte'], '#a5e6d2', '#0b7d6b')),
    'feequipo': ('Team Jesús', equipo('TEAM', 'JESÚS', '#0a7a3f')),
    'fecruz': ('Cruz con flores', cruz_flores()),
    'fepez': ('Pez', pez('JESÚS')),
    'febiblia': ('Tu palabra', libro('Tu palabra')),
    'fecarta': ('Con amor eterno', sobre('con amor, Dios')),
    'fetodolopuedo': ('Filipenses 4:13', rayos_disco(['Todo lo', 'puedo en Él'], ['#f28c5e', '#f7c59f', '#8f6bb8', '#d96f8c'])),
    'feproposito': ('Con propósito', sello('FUI CREADO', 'CON PROPÓSITO', 'SALMO 139', '#e0252f')),
    'feboleto': ('Efesios 2:8', boleto('Salvado', 'POR GRACIA', 'Efesios 2:8')),
    'feteama': ('Dios te ama', corazon_texto(['Dios te ama'], '#f7a6c4', T, YE, 92, 212)),
}


def svg(nombre):
    return (FRASES.get(nombre) or FE[nombre])[1].replace('ID', f'r-{nombre}')
