"""Genera public/stickers/*.webp y src/utils/catalogoStickers.js.

Uso:  python generar.py --fuentes DIR --emojis DIR --fotos DIR   (ver LEEME.md)
Necesita fonttools, numpy, opencv-python-headless, pillow y rsvg-convert.
"""
import argparse, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

import cv2
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
LADO, DOBLE = 400, 800


def svg_a_rgba(cuerpo, caja='-20 -20 440 440'):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{caja}">{cuerpo}</svg>'
    png = subprocess.run(['rsvg-convert', '-w', str(DOBLE), '-h', str(DOBLE)], input=svg.encode(), stdout=subprocess.PIPE, check=True).stdout
    return np.array(Image.open(BytesIO(png)).convert('RGBA')).astype(np.float32)


def suavizar(m, s=1.1):
    return cv2.GaussianBlur(m, (0, 0), s)


def con_borde(im, ancho=20, color=(255, 255, 255)):
    """Borde de recorte parejo: la forma real engordada, con los huecos chicos tapados y las esquinas redondas"""
    im = cv2.copyMakeBorder(im, ancho, ancho, ancho, ancho, cv2.BORDER_CONSTANT)
    m = (im[..., 3] > 60).astype(np.uint8)
    disco = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    m = cv2.morphologyEx(cv2.dilate(m, disco(ancho)), cv2.MORPH_CLOSE, disco(12))
    contornos, orden = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, o in zip(contornos, orden[0]):
        if o[3] >= 0 and cv2.contourArea(c) < DOBLE * DOBLE * 0.004:
            cv2.drawContours(m, [c], -1, 1, -1)
    alfa = suavizar(np.where(suavizar(m.astype(np.float32), 5) > 0.5, 1.0, 0.0).astype(np.float32))
    a = im[..., 3:4] / 255
    fuera = np.empty_like(im)
    fuera[..., :3] = im[..., :3] * a + np.array(color, np.float32) * (1 - a)
    fuera[..., 3] = np.maximum(alfa, a[..., 0]) * 255
    return fuera


def cuadrar(im, aire=6):
    """Recorta al dibujo y lo centra en un cuadrado: todos ocupan lo mismo"""
    ys, xs = np.where(im[..., 3] > 8)
    im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = im.shape[:2]
    e = (LADO - 2 * aire) / max(h, w)
    a = im[..., 3:4] / 255
    pre = np.dstack([im[..., :3] * a, im[..., 3]])
    pre = cv2.resize(pre, (max(1, round(w * e)), max(1, round(h * e))), interpolation=cv2.INTER_AREA if e < 1 else cv2.INTER_CUBIC)
    lienzo = np.zeros((LADO, LADO, 4), np.float32)
    y, x = (LADO - pre.shape[0]) // 2, (LADO - pre.shape[1]) // 2
    lienzo[y:y + pre.shape[0], x:x + pre.shape[1]] = pre
    k = np.maximum(lienzo[..., 3:4] / 255, 1e-4)
    lienzo[..., :3] = lienzo[..., :3] / k
    return Image.fromarray(np.clip(lienzo, 0, 255).astype(np.uint8), 'RGBA')


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--fuentes', required=True); a.add_argument('--emojis', required=True); a.add_argument('--fotos', required=True)
    a.add_argument('--salida', default=os.path.join(RAIZ, 'public', 'stickers'))
    o = a.parse_args()
    os.environ['LAU_FUENTES'] = o.fuentes
    sys.path.insert(0, AQUI)
    import amigos, collage, emojis, frases, marca
    os.makedirs(o.salida, exist_ok=True)
    tareas = [(n, lambda n=n: cuadrar(svg_a_rgba(amigos.svg(n), '-60 -60 520 520'))) for n in amigos.AMIGOS]
    tareas += [(n, lambda n=n: cuadrar(con_borde(svg_a_rgba(frases.svg(n), '-60 -60 520 520'), 16))) for n in [*frases.FRASES, *frases.FE]]
    tareas += [(n, lambda n=n: cuadrar(con_borde(svg_a_rgba(marca.svg(n), '-60 -60 520 520'), 16))) for n in marca.MARCA]
    tareas += [(n, lambda f=f: cuadrar(con_borde(np.array(Image.open(os.path.join(o.emojis, f'{f}.png')).convert('RGBA').resize((600, 600), Image.LANCZOS)).astype(np.float32), 15))) for n, (_, f) in emojis.EMOJIS.items()]
    tareas += [(n, lambda n=n: cuadrar(collage.recorte(n, o.fotos))) for n in collage.COLLAGE]

    def hacer(t):
        t[1]().save(os.path.join(o.salida, f'{t[0]}.webp'), quality=84, alpha_quality=90, method=6)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(hacer, tareas))

    grupos = {'lau': marca.MARCA, 'personajes': amigos.AMIGOS, 'frases': frases.FRASES, 'fe': frases.FE, 'collage': collage.COLLAGE, 'emojis': emojis.EMOJIS}
    lineas = ',\n'.join(f"  {g}: {{ " + ', '.join(f"{n}: {json.dumps(d[0], ensure_ascii=False)}" for n, d in D.items()) + ' }' for g, D in grupos.items())
    with open(os.path.join(RAIZ, 'src', 'utils', 'catalogoStickers.js'), 'w') as f:
        f.write(f'/* Lo escribe scripts/stickers/generar.py. Cada id es un archivo de public/stickers. */\nexport default {{\n{lineas},\n}}\n')
    sobran = {f[:-5] for f in os.listdir(o.salida) if f.endswith('.webp')} - {t[0] for t in tareas}
    print(len(tareas), 'stickers;', sum(os.path.getsize(os.path.join(o.salida, f)) for f in os.listdir(o.salida)) // 1024, 'KB;', 'sobran:', sorted(sobran) or 'ninguno')


if __name__ == '__main__':
    main()
