import { describe, expect, it, vi } from 'vitest'
import { FICHA, estiloMiniatura, posicion, ventana } from '@/utils/encuadre'
import { AVATARES, imagenDe, numeroAvatar, rasgosDe } from '@/utils/usuario'
import { MODELOS, RASGOS, alAzar, completar } from '@/utils/avatar/rasgos'
import { svgDe } from '@/utils/avatar/dibujo'
import { COLOR_BASE, acentoDe } from '@/utils/colorPortada'

const ajustado = { modo: 'recorte', x: 14, y: -60, escala: 1.6 }

describe('encuadre del retrato', () => {
  it('la miniatura muestra la misma posición que la ficha, en otra ventana', () => {
    const foto = posicion(ajustado, 0.9)
    const v = ventana(ajustado, foto)
    const e = estiloMiniatura(ajustado, 0.9)
    expect((parseFloat(e.left) / 100) * v.lado + v.x).toBeCloseTo(foto.x, 1)
    expect((parseFloat(e.top) / 100) * v.lado + v.y).toBeCloseTo(foto.y, 1)
    expect((parseFloat(e.width) / 100) * v.lado).toBeCloseTo(foto.ancho, 1)
  })
  it('usa x, y y escala: dos ajustes distintos no se ven igual', () => {
    expect(estiloMiniatura(ajustado, 1)).not.toEqual(estiloMiniatura({ ...ajustado, x: 0 }, 1))
    expect(estiloMiniatura(ajustado, 1)).not.toEqual(estiloMiniatura({ ...ajustado, escala: 1 }, 1))
  })
  it('la cabeza nunca se sale por arriba y siempre queda dentro de la miniatura', () => {
    for (const escala of [0.6, 1, 1.6, 2.5]) for (const y of [-60, 0, 60]) for (const p of [0.6, 1, 1.5]) {
      const foto = posicion({ modo: 'recorte', x: 0, y, escala }, p)
      const v = ventana({ modo: 'recorte', escala }, foto)
      expect(foto.y).toBeGreaterThanOrEqual(15.9)
      expect(foto.y).toBeGreaterThanOrEqual(v.y)
      expect(foto.y).toBeLessThan(v.y + v.lado)
    }
  })
  it('una cara agrandada entra completa: la miniatura muestra casi todo el alto de la ficha', () => {
    const v = ventana(ajustado, posicion(ajustado, 0.9))
    expect(v.y).toBeLessThan(16)
    expect(v.y + v.lado).toBeGreaterThan(215)
  })
  it('una foto con fondo, incluso de una cuenta sin encuadre guardado, llena el marco', () => {
    for (const p of [0.5, 1, 2]) {
      const f = posicion(null, p)
      expect(f.x).toBeLessThanOrEqual(0)
      expect(f.x + f.ancho).toBeGreaterThanOrEqual(FICHA.ancho)
      expect(f.y).toBeLessThanOrEqual(FICHA.marcoY)
    }
  })
})

describe('retrato 2D', () => {
  it('es estable por cuenta y cubre toda la familia', () => {
    expect(numeroAvatar({ id: 57 })).toBe(numeroAvatar({ id: 57, name: 'Otro nombre' }))
    expect(new Set(Array.from({ length: 60 }, (_, i) => numeroAvatar({ id: i + 1 }))).size).toBe(AVATARES)
  })
  it('cada opción del catálogo se dibuja sin huecos, sobre cualquier modelo', () => {
    for (const [clave, r] of Object.entries(RASGOS)) for (const v of r.colores ?? r.opciones.map((o) => o.id)) {
      const svg = svgDe({ ...MODELOS[1], [clave]: v }, { cuadro: true })
      expect(svg, `${clave}: ${v}`).not.toMatch(/undefined|NaN|null/)
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'), `${clave}: ${v}`).toBeNull()
    }
    for (let i = 0; i < 40; i++) expect(svgDe(alAzar())).not.toMatch(/undefined|NaN/)
  })
  it('los cambios de la persona se suman a su modelo y lo desconocido se ignora', () => {
    expect(completar(1, { pelo: 'afro', colorPelo: '#ff6fa8' })).toMatchObject({ ...MODELOS[1], pelo: 'afro', colorPelo: '#ff6fa8' })
    expect(completar(1, { pelo: '"><script>', piel: 'red', otra: 'x' })).toEqual(MODELOS[1])
    expect(rasgosDe({ id: 9, retrato: { avatar: 4, rasgos: { boca: 'risa' } } })).toEqual({ ...MODELOS[4], boca: 'risa' })
  })
  it('respeta el elegido, ignora uno inválido y la foto tiene prioridad', () => {
    expect(numeroAvatar({ id: 57, retrato: { avatar: 3 } })).toBe(3)
    expect(numeroAvatar({ id: 57, retrato: { avatar: 99 } })).toBe(numeroAvatar({ id: 57 }))
    const conFoto = { id: 1, imagen_url: 'https://x.test/perfiles/rec-1.webp', retrato: { ...ajustado, avatar: 3 } }
    expect(imagenDe(conFoto).src).toContain('rec-1.webp')
    expect(imagenDe(conFoto, { fallo: true })).toMatchObject({ esAvatar: true, rasgos: MODELOS[3] })
    expect(imagenDe({ id: 1, imagen_url: 'https://x.test/perfiles/img.jpg' }).esAvatar).toBe(true)
  })
})

describe('acento de la carátula', () => {
  const lleno = (r: number, g: number, b: number) => new Uint8ClampedArray(Array.from({ length: 576 }, () => [r, g, b, 255]).flat())
  it('toma el tono vivo y deja un icono legible encima', () => {
    const naranja = acentoDe(lleno(255, 150, 20))
    expect(naranja.rgb.split(', ').map(Number)[0]).toBeGreaterThan(200)
    expect(naranja.sobre).toBe('#1b1626')
    expect(acentoDe(lleno(20, 40, 190)).sobre).toBe('#ffffff')
  })
  it('sin color usa el morado de LaU', () => {
    expect(acentoDe(lleno(120, 120, 120))).toEqual(COLOR_BASE)
    expect(acentoDe(new Uint8ClampedArray(0))).toEqual(COLOR_BASE)
  })
})

describe('reproductor', () => {
  it('usa un solo audio, cambia de pista sin duplicar y no suena solo', async () => {
    const creados: any[] = []
    vi.stubGlobal('Audio', class extends EventTarget { paused = true; #src = ''; get src() { return this.#src } set src(v) { this.#src = v; this.paused = true } currentTime = 0; duration = 30; preload = ''; constructor() { super(); creados.push(this) } play() { this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve() } pause() { this.paused = true; this.dispatchEvent(new Event('pause')) } })
    const { alternarMusica, anotarTarjeta, cerrarMusica, minutos, reproductor } = await import('@/utils/reproductor')
    expect(creados).toHaveLength(0)
    const tarjeta = document.createElement('div')
    anotarTarjeta(1, tarjeta, true)
    alternarMusica({ id: 1, itunes_preview_url: 'a.m4a' })
    expect([reproductor.sonando, reproductor.tarjetaVisible]).toEqual([true, true])
    alternarMusica({ id: 2, itunes_preview_url: 'b.m4a' })
    expect(creados).toHaveLength(1)
    expect([creados[0].src, reproductor.post.id, reproductor.tarjetaVisible]).toEqual(['b.m4a', 2, false])
    alternarMusica({ id: 2, itunes_preview_url: 'b.m4a' })
    expect(reproductor.sonando).toBe(false)
    alternarMusica({ id: 3 }) // sin vista previa no pasa nada
    expect(reproductor.post.id).toBe(2)
    cerrarMusica()
    expect(reproductor.post).toBeNull()
    expect(minutos(65)).toBe('1:05')
    vi.unstubAllGlobals()
  })
})
