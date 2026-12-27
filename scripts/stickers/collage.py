"""Collage: fotos de dominio público recortadas, en trama de puntos y con borde de papel cortado a tijera."""
import os

import cv2
import numpy as np

LADO = 760
CREMA = (251, 246, 233)
# id: (nombre, archivo, modo). Una lista de puntos recorta a mano (en % de la foto); «oscuro»: el fondo es negro;
# «sombra»: fondo con sombra marcada; «entero»: se unen las partes que el fondo blanco separa
COLLAGE = {
    'coplatano': ('Plátano', 'banana-2'), 'cochile': ('Chile dulce', 'chile'), 'cotelefono': ('Teléfono', 'telefono-5', 'entero'), 'cobola': ('Pompón', 'bola'), 'codona': ('Dona', 'dona'), 'codisco': ('Vinilo', 'disco'),
    'cocalculadora': ('Calculadora', 'calculadora', 'entero'), 'cotijeras': ('Tijeras', 'tijeras2'), 'colapiz': ('Lápiz', 'lapiz'), 'comicro': ('Micrófono', 'micro', 'sombra'), 'colentes': ('Lentes', 'lentes'),
    'cobotas': ('Botas', 'botas'), 'coaudifonos': ('Audífonos', 'audifonos'), 'copie': ('Pie de cereza', 'pie'), 'cogalleta': ('Galleta', 'galleta'), 'colimon': ('Limones', 'limon'), 'collave': ('Llave', 'llave'),
    'comanzana': ('Manzana', 'manzana', 'sombra'), 'cocafe': ('Granos de café', 'cafe'), 'corosa': ('Rosa de billetes', 'flor'), 'coluna': ('Luna', 'luna-5', 'oscuro'),
    'cojupiter': ('Júpiter', 'ojo-2', 'oscuro'),
    'coojo': ('Ojo', 'ojo-3', [(17, 26), (34, 8), (62, 6), (84, 22), (91, 46), (82, 68), (62, 84), (38, 84), (20, 72), (12, 50)]),
    'coradio': ('Radio', 'radio-5', [(11, 14), (18, 13), (20, 10), (38, 7), (62, 7), (80, 10), (83, 13), (88, 14), (89, 50), (86, 92), (15.5, 91.5), (11, 50)]),
}


def _mascara(im, modo):
    h, w = im.shape[:2]
    if isinstance(modo, list):
        m = np.zeros((h, w), np.uint8)
        cv2.fillPoly(m, [np.array([(x * w / 100, y * h / 100) for x, y in modo], np.int32)], 1)
        return m
    lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32)
    orilla = np.concatenate([lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3), lab[:, :6].reshape(-1, 3), lab[:, -6:].reshape(-1, 3)])
    lejos = np.linalg.norm(lab - np.median(orilla, 0), axis=2)
    parecido = (lejos < {'oscuro': 26, 'sombra': 30}.get(modo, 13)).astype(np.uint8)
    _, etiquetas = cv2.connectedComponents(parecido)
    borde = np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))
    fondo = np.isin(etiquetas, borde[borde > 0])
    if modo in ('oscuro', 'sombra'):
        m = cv2.morphologyEx((~fondo).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9)))
        _, e, est, _ = cv2.connectedComponentsWithStats(m)
        return (e == 1 + est[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    # GrabCut afina la orilla y deja afuera la sombra
    gc = np.where(fondo, cv2.GC_BGD, cv2.GC_PR_FGD).astype(np.uint8)
    sombra = (lejos < 34) & (np.abs(lab[..., 1] - 128) < 6) & (np.abs(lab[..., 2] - 128) < 8) & (lab[..., 0] > 120)
    gc[sombra & ~fondo & (cv2.dilate(fondo.astype(np.uint8), np.ones((25, 25))) > 0)] = cv2.GC_PR_BGD
    try:
        cv2.grabCut(im[..., ::-1].copy(), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    except cv2.error:
        pass
    m = np.isin(gc, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7))), cv2.MORPH_OPEN, np.ones((3, 3)))
    n, e, est, _ = cv2.connectedComponentsWithStats(m)
    grandes = [i for i in range(1, n) if est[i, cv2.CC_STAT_AREA] > 0.05 * est[1:, cv2.CC_STAT_AREA].max()]
    m = np.isin(e, grandes).astype(np.uint8)
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((49, 49))) if modo == 'entero' else m


def _trama(gris, m, paso=8.6):
    """Puntos a 45°, más gordos en lo oscuro. Se dibuja al doble y se achica para que los puntos queden redondos."""
    a, b = np.percentile(gris[m > 0], (3, 97))
    luz = np.clip((gris.astype(np.float32) - a) / max(1, b - a), 0, 1) ** 0.85
    luz = cv2.GaussianBlur(luz, (0, 0), 2.2)
    h, w = gris.shape
    S = 3
    y, x = np.mgrid[0:h * S, 0:w * S].astype(np.float32) / S
    u, v = (x + y) * np.sqrt(0.5) / paso, (y - x) * np.sqrt(0.5) / paso
    d = np.hypot(u - np.round(u), v - np.round(v))
    r = 0.74 * np.sqrt(1 - cv2.resize(luz, (w * S, h * S)))
    return cv2.resize(((d > r) * 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA)


def recorte(n, fotos):
    _, archivo, *modo = COLLAGE[n]
    im = cv2.imread(os.path.join(fotos, f'{archivo}.img'))[..., ::-1]
    e = LADO / max(im.shape[:2])
    im = cv2.resize(im, None, fx=e, fy=e, interpolation=cv2.INTER_AREA if e < 1 else cv2.INTER_CUBIC)
    m = _mascara(im, modo[0] if modo else None)
    A = 130
    im, m = cv2.copyMakeBorder(im, A, A, A, A, cv2.BORDER_REPLICATE), cv2.copyMakeBorder(m, A, A, A, A, cv2.BORDER_CONSTANT)
    ys, xs = np.where(m)
    # El objeto manda: se agranda hasta llenar, así la trama mide lo mismo en todos
    lado = max(np.ptp(ys), np.ptp(xs)) + 1
    k = 620 / lado
    im, m = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), (cv2.resize(m.astype(np.float32), None, fx=k, fy=k) > 0.5).astype(np.uint8)
    m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.5) > 0.5).astype(np.uint8)
    tinta = _trama(cv2.cvtColor(im, cv2.COLOR_RGB2GRAY), m)
    # Papel: la silueta engordada y simplificada a tijeretazos rectos
    disco = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))
    gordo = cv2.morphologyEx(cv2.dilate(m, disco), cv2.MORPH_CLOSE, disco)
    papel = np.zeros_like(m)
    for c in cv2.findContours(gordo, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        cv2.fillPoly(papel, [cv2.approxPolyDP(c, 13, True)], 1)
    papel |= cv2.dilate(m, np.ones((15, 15), np.uint8))
    alfa = cv2.GaussianBlur(papel.astype(np.float32), (0, 0), 0.9)
    dentro = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9)[..., None]
    t = tinta.astype(np.float32)[..., None] / 255
    foto = np.array((21, 18, 28), np.float32) * (1 - t) + np.array((255, 255, 255), np.float32) * t
    sale = foto * dentro + np.array(CREMA, np.float32) * (1 - dentro)
    return np.dstack([sale, alfa * 255]).astype(np.float32)
