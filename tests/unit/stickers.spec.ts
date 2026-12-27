import { existsSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CATEGORIAS, STICKERS, pintarSticker, urlSticker } from '@/utils/stickers'
import { imagenesDe, rinconDe } from '@/utils/rincon'
import { LADO, aLaFoto, cajaDe, cajaVisible, escalaBase } from '@/utils/stickerPropio'

describe('catálogo de stickers', () => {
  it('cada id es único, lo acepta la API y tiene su dibujo o su archivo', () => {
    const ids = CATEGORIAS.flatMap((c) => Object.keys(c.stickers))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(Object.keys(STICKERS).length)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]{1,20}$/)
      expect(STICKERS[id]).toBeTruthy()
      const url = urlSticker(id)
      if (url) { expect(existsSync(`public${url}`), id).toBe(true); expect(pintarSticker(id)).toContain(url) } else expect(pintarSticker(id)).toContain('class="borde"')
    }
  })
  it('no sobran archivos ni pesan de más', () => {
    const archivos = readdirSync('public/stickers')
    expect(archivos.filter((f) => !STICKERS[f.replace('.webp', '')])).toEqual([])
    expect(Math.max(...archivos.map((f) => statSync(`public/stickers/${f}`).size))).toBeLessThan(60 * 1024)
  })
  it('los de siempre siguen: hay perfiles que ya los usan', () => {
    for (const id of ['pupusa', 'torogoz', 'taza', 'estrella', 'calculadora', 'birrete']) { expect(STICKERS[id]).toBeTruthy(); expect(urlSticker(id)).toBeNull() }
  })
  it('en un perfil, los propios se muestran con la dirección que manda la API', () => {
    const objetos = [{ id: 'a', tipo: 'propio', valor: 'x1', url: 'https://api/x1.webp' }, { id: 'b', tipo: 'propio', valor: 'sin-direccion' }, { id: 'c', tipo: 'sticker', valor: 'frcabal' }, { id: 'd', tipo: 'texto', valor: 'Hola' }]
    const r = rinconDe({ rincon: { tapa: 'azul', objetos } })
    expect(r.objetos.map((o) => o.id)).toEqual(['a', 'c', 'd'])
    expect(imagenesDe(r.objetos)).toEqual(['https://api/x1.webp', 'frcabal'])
  })
})

describe('taller: tu propio sticker', () => {
  const marco = { x: 0, y: 0, ancho: 1000, alto: 500 }
  it('una forma se llena con la foto; un recorte entra completo', () => {
    expect(escalaBase(marco, 'circulo') * marco.alto).toBeCloseTo(412)
    expect(escalaBase(marco, 'silueta') * marco.ancho).toBeCloseTo(412)
  })
  it('lo trazado con el dedo cae en el mismo punto de la foto aunque esté movida, girada y acercada', () => {
    const ajuste = { x: 30, y: -12, escala: 1.7, giro: 35 }, forma = 'mano', punto = { x: 321, y: 77 }
    const f = aLaFoto(punto, { ajuste, marco, forma }), k = escalaBase(marco, forma) * ajuste.escala, g = (ajuste.giro * Math.PI) / 180, dx = (f.x - 500) * k, dy = (f.y - 250) * k
    expect(dx * Math.cos(g) - dy * Math.sin(g) + LADO / 2 + ajuste.x).toBeCloseTo(punto.x)
    expect(dx * Math.sin(g) + dy * Math.cos(g) + LADO / 2 + ajuste.y).toBeCloseTo(punto.y)
  })
  it('encuentra lo que quedó dibujado', () => {
    expect(cajaDe([{ x: 4, y: 9 }, { x: 10, y: 2 }])).toEqual({ x: 4, y: 2, ancho: 6, alto: 7 })
    const d = new Uint8ClampedArray(5 * 4 * 4)
    expect(cajaVisible(d, 5, 4)).toBeNull()
    for (const [x, y] of [[1, 1], [3, 2]]) d[(y * 5 + x) * 4 + 3] = 255
    expect(cajaVisible(d, 5, 4)).toEqual({ x: 1, y: 1, ancho: 3, alto: 2 })
  })
})
