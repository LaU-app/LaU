"""Stickers de la marca LaU. El logo es el original (public/LaU1.png), calcado punto por punto: nunca se redibuja."""
import os
from math import cos, sin, pi

import cv2

import frases as f
from frases import AL, BA, GR, MA, R, TI, YE, Letra, c, circ, l, p, rect

MORADO, HONDO, LILA, AMARILLO, NARANJA, ROSA, AZUL, VERDE, CREMA, T = '#8a2be2', '#5a12a3', '#c9a2f5', '#ffd23f', '#ff6b35', '#ff5c8a', '#0054e9', '#12b76a', '#fff6e4', '#15121c'
RI, PX = Letra('Righteous-Regular.ttf'), Letra('PressStart2P-Regular.ttf')


def _calcar():
    alfa = cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'LaU1.png'), cv2.IMREAD_UNCHANGED)[..., 3]
    alfa = cv2.copyMakeBorder(alfa, 2, 2, 2, 2, cv2.BORDER_CONSTANT)
    grande = cv2.GaussianBlur(cv2.resize(alfa, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), (0, 0), 1.2)
    contornos, _ = cv2.findContours((grande > 127).astype('uint8'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_TC89_KCOS)
    return ''.join('M' + 'L'.join(f'{x / 4 - 2:.1f} {y / 4 - 2:.1f}' for x, y in q[:, 0]) + 'Z' for q in contornos if cv2.contourArea(q) > 200)


LOGO = _calcar()  # ocupa 500 × 457


def logo(x, y, ancho, color, mas='', giro=0):
    """Centrado en (x, y)"""
    k = ancho / 500
    return f'<path d="{LOGO}" fill="{color}" fill-rule="evenodd"{mas} transform="translate({x} {y}) rotate({giro}) scale({k:.4f}) translate(-250 -228.500)"/>'


def contorno(x, y, ancho, color, grosor, giro=0):
    return logo(x, y, ancho, color, f' stroke="{color}" stroke-width="{grosor * 500 / ancho:.0f}" stroke-linejoin="round"', giro)


def g(giro, *partes): return f'<g transform="rotate({giro} 200 200)">{"".join(partes)}</g>'


def estrella(x, y, r, col, puntas=8, dentro=0.5, giro=0):
    P = [(x + (r if i % 2 == 0 else r * dentro) * cos(i * pi / puntas + giro), y + (r if i % 2 == 0 else r * dentro) * sin(i * pi / puntas + giro)) for i in range(puntas * 2)]
    return p('M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in P) + 'Z', col, f' stroke="{col}" stroke-width="{r * .16:.1f}" stroke-linejoin="round"')


def recorte(nombre, d, dentro): return f'<clipPath id="ID-{nombre}"><path d="{d}"/></clipPath><g clip-path="url(#ID-{nombre})">{dentro}</g>'


def app():
    return g(-6, p(rect(40, 40, 320, 320, 78), MORADO), logo(200, 206, 224, '#fff'))


def sol():
    n, rayos = 14, ''
    for i in range(n):
        a, b = i * 2 * pi / n, (i + .5) * 2 * pi / n
        rayos += p(f'M200 200L{200 + 300 * cos(a):.0f} {200 + 300 * sin(a):.0f}L{200 + 300 * cos(b):.0f} {200 + 300 * sin(b):.0f}Z', '#ffb52e')
    d = circ(200, 200, 172)
    return recorte('sol', d, p(d, AMARILLO) + rayos) + l(d, T, 10) + contorno(200, 206, 210, '#fff', 34) + contorno(200, 206, 210, T, 16) + logo(200, 206, 210, MORADO)


def capas():
    tonos = [ROSA, NARANJA, AMARILLO, '#35c4b5']
    return g(-5, *(contorno(182 + i * 13, 186 + i * 13, 292, tonos[i - 1], 12) for i in range(4, 0, -1)), contorno(182, 186, 292, '#fff', 12), logo(182, 186, 292, MORADO))


def neon():
    ladrillo = ''.join(p(rect(24 + (i % 2) * -34 + j * 70, 92 + i * 27, 64, 22, 4), '#241a38') for i in range(8) for j in range(7))
    d = rect(24, 84, 352, 232, 34)
    luz = '<filter id="ID-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="17"/></filter>'
    return g(-4, luz, recorte('n', d, p(d, '#150e24') + ladrillo + f'<g filter="url(#ID-b)" opacity=".95">{contorno(200, 202, 206, "#b03bff", 20)}</g>'), l(d, T, 9), contorno(200, 202, 206, '#d58bff', 12), logo(200, 202, 206, '#fff8ff'), l('M96 84V58M304 84V58', '#6d6483', 6))


def graduada():
    gorro = p('M118 96L206 62L294 96L206 132Z', T, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + p('M156 116V150Q206 172 256 150V116L206 136Z', '#2b2440', f' stroke="{T}" stroke-width="8" stroke-linejoin="round"') + l('M206 96L286 108V158', AMARILLO, 8) + p('M276 156h20l6 32h-32z', AMARILLO, f' stroke="{T}" stroke-width="5" stroke-linejoin="round"')
    return logo(206, 232, 306, MORADO) + f'<g transform="translate(-122 -48) rotate(-14 206 100)">{gorro}</g>'


def casete():
    d = rect(24, 84, 352, 232, 26)
    carrete = lambda x: c(x, 236, 25, '#fff', f' stroke="{T}" stroke-width="8"') + ''.join(l(f'M{x + 9 * cos(a):.1f} {236 + 9 * sin(a):.1f}L{x + 19 * cos(a):.1f} {236 + 19 * sin(a):.1f}', T, 6) for a in (i * pi / 3 for i in range(6)))
    return g(-7, p(d, ROSA, f' stroke="{T}" stroke-width="10"'), p(rect(52, 108, 296, 162, 14), CREMA, f' stroke="{T}" stroke-width="7"'), p('M56 178H344V196H56Z', MORADO), p('M56 200H344V210H56Z', NARANJA), logo(200, 143, 62, MORADO), p(rect(118, 214, 164, 46, 23), '#2b2440'), carrete(150), carrete(250), p('M98 316L116 284H284L302 316Z', '#e13f70', f' stroke="{T}" stroke-width="8" stroke-linejoin="round"'))


def taza():
    vapor = l('M150 74q-20 -20 0 -40M206 66q-20 -22 0 -44M262 74q-20 -20 0 -40', LILA, 13)
    return vapor + l('M290 158h26a48 48 0 0 1 0 96h-26', T, 38) + l('M290 158h26a48 48 0 0 1 0 96h-26', MORADO, 20) + p('M92 108H306V268Q306 330 244 330H154Q92 330 92 268Z', MORADO, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + p('M92 108H306V128H92Z', LILA) + l('M92 108H306V268Q306 330 244 330H154Q92 330 92 268Z', T, 10) + logo(199, 230, 128, '#fff')


def cuaderno():
    aros = ''.join(p(rect(58, 92 + i * 38, 44, 15, 7), '#d9d5e6', f' stroke="{T}" stroke-width="6"') for i in range(6))
    return g(6, p(rect(80, 54, 256, 300, 24), '#fff', f' stroke="{T}" stroke-width="10"'), p(rect(80, 46, 248, 300, 24), MORADO, f' stroke="{T}" stroke-width="10"'), p('M286 50V342', 'none'), p(rect(284, 51, 22, 290, 0), AMARILLO), logo(188, 156, 128, '#fff'), p(rect(122, 246, 134, 58, 10), CREMA), p(MA.linea('mis apuntes', 34, 189, 284, cabe=116), T), aros)


def carne():
    persona = c(108, 188, 27, '#fff') + p('M62 262Q62 222 108 222Q154 222 154 262Z', '#fff')
    barras = ''.join(l(f'M{262 + i * 8.6:.0f} 252V282', T, w) for i, w in enumerate((4, 2, 5, 2, 3, 6, 2, 4, 3, 2)))
    d = rect(26, 82, 348, 236, 30)
    return g(-6, recorte('k', d, p(d, '#fff') + p('M26 82H374V136H26Z', MORADO)), l(d, T, 10), logo(74, 110, 40, '#fff'), p(RI.linea('CARNÉ DE COMPA', 26, 356, 119, 1, 'd', cabe=238), '#fff'), p(rect(50, 152, 116, 116, 18), AMARILLO), recorte('q', rect(50, 152, 116, 116, 18), persona), p(RI.linea('Vos', 42, 190, 190, 0, 'i'), T), p(TI.linea('Desvelo y café', 21, 190, 222, 0, 'i', cabe=164), '#5b5670'), p(rect(190, 250, 58, 34, 17), '#d5f5df'), p(TI.linea('ACTIVO', 13, 219, 272), '#0e7a43'), barras, p(MA.linea('vence nunca', 22, 108, 298), '#5b5670'))


def equipo():
    d = GR.linea('TEAM', 82, 200, 122, 6, cabe=250)
    return g(-6, f'<path d="{d}" fill="{AMARILLO}" stroke="{T}" stroke-width="24" stroke-linejoin="round"/><path d="{d}" fill="{AMARILLO}" stroke="{AMARILLO}" stroke-width="7"/>', contorno(200, 248, 232, T, 26), contorno(200, 248, 232, AMARILLO, 12), logo(200, 248, 232, MORADO))


def sello():
    anillo = f'<circle cx="200" cy="200" r="166" fill="#fff" stroke="{MORADO}" stroke-width="12"/><circle cx="200" cy="200" r="108" fill="none" stroke="{MORADO}" stroke-width="6"/>'
    return g(-10, anillo, p(TI.arco('HECHO EN EL SALVADOR', 31, 200, 200, 124, -90, 1), MORADO), p(TI.arco('PARA TU CAMPUS', 31, 200, 200, 124, 90, 2, True), MORADO), logo(200, 206, 132, MORADO))


def globo():
    d = 'M60 74H340a36 36 0 0 1 36 36V236a36 36 0 0 1 -36 36H196L126 336V272H60a36 36 0 0 1 -36 -36V110a36 36 0 0 1 36 -36Z'
    return g(-4, p(d, MORADO, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"'), p(RI.linea('¿Nos vemos', 50, 200, 142, cabe=296), '#fff'), p(RI.linea('en', 50, 118, 226), '#fff'), logo(226, 214, 108, AMARILLO))


def mesirve():
    mano = p('M96 192L132 124Q150 116 152 138L148 176H204Q222 178 218 198L206 254Q202 270 184 270H112Q96 268 96 252Z', AMARILLO, f' stroke="{T}" stroke-width="9" stroke-linejoin="round"') + p(rect(56, 184, 42, 92, 12), '#fff', f' stroke="{T}" stroke-width="9"')
    return g(-5, p(rect(18, 100, 364, 200, 100), '#0e9f5b', f' stroke="{T}" stroke-width="10"'), mano, p(RI.linea('Me', 60, 244, 184, 0, 'i'), '#fff'), p(RI.linea('sirve', 60, 236, 242, 0, 'i', cabe=122), '#fff'))


def volcan():
    d = circ(200, 200, 170)
    rayos = ''.join(p(f'M200 214L{200 + 300 * cos(pi + (i + .2) * pi / 9):.0f} {214 + 300 * sin(pi + (i + .2) * pi / 9):.0f}L{200 + 300 * cos(pi + (i + .7) * pi / 9):.0f} {214 + 300 * sin(pi + (i + .7) * pi / 9):.0f}Z', '#ff8f52') for i in range(9))
    paisaje = p(d, NARANJA) + rayos + c(200, 176, 62, AMARILLO) + p('M10 330L150 168Q172 150 200 166Q228 150 250 168L390 330Z', HONDO) + p('M150 168Q172 150 200 166Q228 150 250 168L232 190L212 178L196 198L176 180L162 190Z', ROSA) + p('M10 300Q110 262 200 288T400 284V400H0Z', '#0e7a43') + p('M0 326Q120 296 230 322T400 318V400H0Z', '#12a15a')
    return recorte('v', d, paisaje) + l(d, T, 10) + contorno(200, 274, 142, '#fff', 14) + logo(200, 274, 142, MORADO)


def bus():
    ventana = lambda x, w=46: p(rect(x, 146, w, 52, 9), '#bfe6ff', f' stroke="{T}" stroke-width="7"')
    rueda = lambda x: c(x, 292, 31, T) + c(x, 292, 13, '#d9d5e6')
    return g(-3, p('M34 122Q34 94 62 94H322Q352 94 360 126L374 196V268Q374 286 356 286H48Q34 286 34 270Z', '#ffcf33', f' stroke="{T}" stroke-width="10" stroke-linejoin="round"'), p('M36 214H374V238H36Z', MORADO), p('M36 242H374V250H36Z', ROSA), ventana(54), ventana(110), ventana(166), ventana(222), p('M288 146H334L350 198H288Z', '#bfe6ff', f' stroke="{T}" stroke-width="7" stroke-linejoin="round"'), p(rect(76, 60, 176, 48, 10), T), p(PX.linea('A LA U', 22, 164, 95, cabe=150), '#ffb52e'), logo(130, 226, 40, '#fff'), p(MA.linea('súbale, súbale', 25, 262, 233, cabe=130), '#fff'), rueda(108), rueda(296), c(362, 262, 8, '#fff', f' stroke="{T}" stroke-width="5"'))


def pupusa():
    masa = 'M36 208C36 118 120 74 204 76C296 78 366 132 364 212C362 292 290 334 198 332C104 330 36 290 36 208Z'
    manchas = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#d98a35" opacity=".55" transform="rotate({r} {x} {y})"/>' for x, y, a, b, r in ((94, 158, 22, 12, -30), (306, 142, 24, 12, 24), (322, 236, 18, 11, -20), (84, 252, 20, 11, 18), (200, 304, 26, 9, 0), (214, 98, 24, 9, 4)))
    queso = p('M330 268q26 4 28 34q0 14 -12 12q-10 -2 -10 -18q-6 -12 -16 -14z', '#fff1b8', f' stroke="{T}" stroke-width="7" stroke-linejoin="round"')
    return g(-8, queso, p(masa, '#f3c06b', f' stroke="{T}" stroke-width="10"'), manchas, l('M58 238Q120 316 214 312Q300 308 346 248', '#e0a24a', 8), logo(200, 202, 176, '#8a4b14'))


def tomate():
    cuerpo = 'M200 108C268 84 356 122 356 214C356 296 292 346 200 346C108 346 44 296 44 214C44 122 132 84 200 108Z'
    hojas = p('M200 116C176 78 132 78 112 96C140 104 150 122 160 138C174 130 186 126 200 128C214 126 226 130 240 138C250 122 260 104 288 96C268 78 224 78 200 116Z', '#12a15a', f' stroke="{T}" stroke-width="9" stroke-linejoin="round"') + l('M200 112Q198 76 222 54', T, 20) + l('M200 112Q198 76 222 54', '#12a15a', 8)
    return p(cuerpo, '#ff4d3d', f' stroke="{T}" stroke-width="10"') + l('M78 202q6 -40 38 -56', '#ffb1a6', 14) + hojas + logo(200, 238, 176, '#fff')


def corazon():
    d = f.corazon(200, 200, 176)
    return g(6, p(d, MORADO, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"'), l('M76 164q-2 -38 34 -46', LILA, 13), logo(200, 198, 166, '#fff'))


def pin():
    d = 'M200 372C130 288 78 232 78 160A122 122 0 0 1 322 160C322 232 270 288 200 372Z'
    return f'<ellipse cx="200" cy="368" rx="76" ry="15" fill="{LILA}"/>' + p(d, MORADO, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + c(200, 160, 84, '#fff', f' stroke="{T}" stroke-width="8"') + logo(200, 164, 104, MORADO)


def grafiti():
    gotas = ''.join(l(f'M{x} {y}V{y + h}', ROSA, 13) + c(x, y + h, 9, ROSA) for x, y, h in ((92, 236, 58), (134, 244, 24), (250, 330, 40), (302, 336, 22)))
    return g(-7, p('M30 250Q10 120 120 92Q230 40 320 96Q410 150 372 256Q340 350 214 336Q60 346 30 250Z', AMARILLO), contorno(200, 196, 270, T, 34), gotas, contorno(200, 196, 270, ROSA, 12), logo(200, 196, 270, '#fff'), l('M62 108l0 34M196 122q34 -8 44 26M300 172v24', '#ffd0df', 9), estrella(344, 112, 24, '#fff', 4, .36), estrella(58, 300, 17, '#fff', 4, .36))


def pixel():
    import numpy as np
    alfa = cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'LaU1.png'), cv2.IMREAD_UNCHANGED)[..., 3]
    n = 22
    m = cv2.resize(cv2.copyMakeBorder(alfa, 0, 0, 0, 0, cv2.BORDER_CONSTANT), (n, n), interpolation=cv2.INTER_AREA) > 120
    k = 15.6
    q = lambda col, dx=0, dy=0: ''.join(p(f'M{28 + x * k + dx:.1f} {40 + y * k + dy:.1f}h{k + .4}v{k + .4}h-{k + .4}z', col) for y, x in np.argwhere(m))
    brillo = ''.join(p(f'M{28 + x * k:.1f} {40 + y * k:.1f}h{k + .4}v{k * .36:.1f}h-{k + .4}z', LILA) for y, x in np.argwhere(m) if y == 0 or not m[y - 1, x])
    return q(HONDO, 10, 10) + q(MORADO) + brillo + p(PX.linea('+1 AMIGO', 20, 112, 356), '#0e9f5b')


def estrellas():
    import random
    azar = random.Random(7)
    tonos = [AMARILLO, '#fff', ROSA, '#7fd6ff', NARANJA]
    d = f'<clipPath id="ID-e"><path d="{LOGO}" clip-rule="evenodd" transform="translate(200 200) scale(.7) translate(-250 -228.500)"/></clipPath>'
    lluvia = ''.join(estrella(30 + (i % 8) * 50 + (i // 8 % 2) * 25 + azar.uniform(-7, 7), 40 + (i // 8) * 46 + azar.uniform(-7, 7), azar.uniform(10, 17), tonos[i % 5], 7, .5, azar.random()) for i in range(64))
    return contorno(200, 200, 350, T, 12) + d + f'<g clip-path="url(#ID-e)">{p(rect(0, 0, 400, 400, 1), MORADO)}{lluvia}</g>'


def desvelo():
    d = circ(200, 200, 170)
    luna = p('M262 74A74 74 0 1 0 322 176A60 60 0 1 1 262 74Z', '#ffe9a8')
    puntos = ''.join(estrella(x, y, r, '#fff', 4, .34) for x, y, r in ((88, 124, 13), (142, 78, 8), (196, 116, 9), (330, 236, 8), (66, 204, 7)))
    return recorte('d', d, p(d, '#221a52') + luna + puntos + p('M0 300H400V400H0Z', MORADO) + p('M0 300q50 -22 100 0t100 0t100 0t100 0v24H0z', MORADO)) + l(d, T, 10) + contorno(166, 206, 172, '#221a52', 14) + logo(166, 206, 172, '#fff') + p(RI.linea('NUNCA DUERME', 24, 200, 338, 0, cabe=168), '#fff')


def cuscatleco():
    d = f'<clipPath id="ID-s"><path d="{LOGO}" clip-rule="evenodd" transform="translate(200 186) scale(.68) translate(-250 -228.500)"/></clipPath>'
    return g(-4, contorno(200, 186, 340, T, 14), d, f'<g clip-path="url(#ID-s)">{p(rect(0, 0, 400, 400, 1), "#fff")}{p("M0 0H400V132H0Z", "#1f4fc4")}{p("M0 232H400V400H0Z", "#1f4fc4")}</g>', f'<path d="{YE.linea("100% guanaco", 50, 104, 306, cabe=176)}" fill="{T}"/>')


def mercadito():
    n, w = 7, 46
    lonas = ''.join(p(f'M{39 + i * w} 92h{w}v58a{w / 2} {w / 2} 0 0 1 -{w} 0z', MORADO if i % 2 == 0 else '#fff', f' stroke="{T}" stroke-width="7" stroke-linejoin="round"') for i in range(n))
    return p('M58 150H342V322H58Z', CREMA, f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + logo(200, 226, 104, MORADO) + p('M36 288H364V326H36Z', '#d99a5b', f' stroke="{T}" stroke-width="10" stroke-linejoin="round"') + p(RI.linea('MERCADITO', 26, 200, 317, 3, cabe=250), T) + p('M52 56H348L361 96H39Z', HONDO, f' stroke="{T}" stroke-width="8" stroke-linejoin="round"') + lonas


def boleto_lau():
    d = 'M20 116H380V166a34 34 0 0 0 0 68V284H20V234a34 34 0 0 0 0 -68Z'
    return g(-8, p(d, MORADO, f' stroke="{T}" stroke-width="9" stroke-linejoin="round"'), l('M286 128V272', '#fff', 5, ' stroke-dasharray="2 13"'), logo(98, 202, 86, '#fff'), p(RI.linea('Admite', 27, 214, 176), AMARILLO), p(RI.linea('1 compa', 34, 214, 214, cabe=126), '#fff'), p(TI.linea('y sus apuntes', 16, 214, 242, cabe=122), LILA), f'<g transform="translate(330 200) rotate(-90)">{p(PX.linea("LAU-503", 13, 0, 6), "#fff")}</g>')


MARCA = {
    'laulogo': ('Logo LaU', logo(200, 200, 350, MORADO)), 'lauapp': ('Icono de LaU', app()), 'laucapas': ('LaU retro', capas()), 'lausol': ('LaU sol', sol()), 'lauteam': ('Team LaU', equipo()),
    'launeon': ('LaU de neón', neon()), 'laubirrete': ('LaU con birrete', graduada()), 'laubus': ('El bus a la U', bus()), 'laupupusa': ('Pupusa LaU', pupusa()), 'lauestrellas': ('LaU de estrellas', estrellas()),
    'laucarne': ('Carné de compa', carne()), 'lauvolcan': ('LaU y el volcán', volcan()), 'laumesirve': ('Me sirve', mesirve()), 'lauglobo': ('¿Nos vemos en LaU?', globo()), 'lautaza': ('Taza LaU', taza()),
    'lautomate': ('Tomate LaU', tomate()), 'laugrafiti': ('LaU grafiti', grafiti()), 'laucuaderno': ('Cuaderno LaU', cuaderno()), 'laucasete': ('Casete LaU', casete()), 'laupixel': ('LaU de 8 bits', pixel()),
    'laudesvelo': ('LaU nunca duerme', desvelo()), 'lauguanaco': ('100% guanaco', cuscatleco()), 'laucorazon': ('Corazón LaU', corazon()), 'laupin': ('Aquí estudio', pin()), 'laumercadito': ('Mercadito LaU', mercadito()), 'lauboleto': ('Admite 1 compa', boleto_lau()), 'lausello': ('Hecho en El Salvador', sello()),
}


def svg(nombre): return MARCA[nombre][1].replace('ID-', f'{nombre}-')
