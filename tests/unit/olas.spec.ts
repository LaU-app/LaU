import { afterEach, describe, expect, it, vi } from 'vitest'
import { VACIA, avanzar, borde, crearOla, pintar } from '@/utils/olas'
import { banda, crearOido, puedeEscuchar, vaiven } from '@/utils/ritmo'

const callada = { graves: 0, medios: 0, agudos: 0, golpe: 0 }
const tarjeta = { ancho: 350, alto: 94 }
const correr = (ola: any, segundos: number, datos: any) => { let sigue = true, n = 0; while (n++ < segundos * 60 && (sigue = avanzar(ola, 1 / 60, { ...tarjeta, fuerza: callada, ...datos }))); return { sigue, n } }

describe('olas de la música', () => {
  it('el agua llega hasta donde va la canción', () => {
    const ola = crearOla(-0.12)
    for (const nivel of [0.1, 0.5, 0.95]) { correr(ola, 2, { nivel, sonando: true }); expect(ola.nivel).toBeCloseTo(nivel, 2); for (let y = 0; y <= 94; y += 10) expect(Math.abs(borde(ola, 2, y, 350) - nivel * 350)).toBeLessThan(26) }
  })
  it('con más fuerza se levanta más, y sin sonar se aquieta y deja de dibujar', () => {
    const suave = crearOla(0.5, true), fuerte = crearOla(0.5, true)
    correr(suave, 1, { nivel: 0.5, sonando: true }); correr(fuerte, 1, { nivel: 0.5, sonando: true, fuerza: { graves: 1, medios: 1, agudos: 1, golpe: 0 } })
    expect(fuerte.altos[2]).toBeGreaterThan(suave.altos[2] * 2)
    const { sigue, n } = correr(fuerte, 10, { nivel: 0.5, sonando: false })
    expect(sigue).toBe(false); expect(n).toBeLessThan(180)
  })
  it('un golpe empuja y salpica, con un tope, y todo vuelve a su lugar', () => {
    const ola = crearOla(0.4, true)
    for (let i = 0; i < 40; i++) { avanzar(ola, 1 / 60, { ...tarjeta, nivel: 0.4, sonando: true, fuerza: { ...callada, golpe: 1 } }); expect(ola.gotas.length).toBeLessThanOrEqual(14) }
    expect(ola.empuje).toBeGreaterThan(2)
    correr(ola, 3, { nivel: 0.4, sonando: true })
    expect(ola.gotas).toHaveLength(0); expect(Math.abs(ola.empuje)).toBeLessThan(0.5)
  })
  it('al terminar se vacía', () => {
    const ola = crearOla(1, true)
    expect(correr(ola, 6, { nivel: VACIA, sonando: false }).sigue).toBe(false)
    expect(ola.nivel).toBeCloseTo(VACIA, 2)
  })
  it('cada cuadro borra el lienzo entero y fija su escala, aunque el navegador lo haya reiniciado', () => {
    const pasos: any[] = [], ctx: any = new Proxy({ canvas: { width: 438, height: 118 } }, { get: (o: any, k) => o[k] ?? ((...a: any[]) => { if (k === 'setTransform' || k === 'clearRect') pasos.push([k, ...a]) }), set: () => true })
    pintar(ctx, crearOla(1), 350, 94, '1, 2, 3')
    expect(pasos).toEqual([['setTransform', 1, 0, 0, 1, 0, 0], ['clearRect', 0, 0, 438, 118], ['setTransform', 438 / 350, 0, 0, 118 / 94, 0, 0]])
    pasos.length = 0
    pintar(ctx, crearOla(VACIA), 350, 94, '1, 2, 3')
    expect(pasos).toHaveLength(2) // vacía: solo limpia
  })
  it('las láminas juntas no tiñen más de un 31 %: el texto se sigue leyendo', () => {
    const tintas: number[] = [], ctx: any = new Proxy({ canvas: { width: 700, height: 188 } }, { get: (o: any, k) => o[k] ?? (() => {}), set: (o, k, v) => { if (k === 'fillStyle') tintas.push(Number(/([\d.]+)\)$/.exec(v)![1])); o[k] = v; return true } })
    pintar(ctx, crearOla(0.5), 350, 94, '1, 2, 3')
    expect(1 - tintas.reduce((t, a) => t * (1 - a), 1)).toBeLessThan(0.31)
  })
})

describe('ritmo', () => {
  it('separa las bandas del espectro', () => {
    const e = new Uint8Array(512); e.fill(255, 1, 4) // 47 Hz por casilla a 48 kHz
    expect(banda(e, 48000, 40, 160)).toBe(1); expect(banda(e, 48000, 300, 2200)).toBe(0)
  })
  it('encuentra los golpes de una canción fuerte y de una suave por igual', () => {
    for (const volumen of [1, 0.45]) {
      const oido = crearOido(); let golpes = 0
      for (let i = 0; i < 60 * 8; i++) { const t = i / 60, g = (0.25 + 0.6 * Math.exp(-(t % 0.5) * 9)) * volumen; if (oido({ graves: g, medios: 0.3, agudos: 0.2 }, 1 / 60).golpe && t >= 3) golpes++ }
      expect(golpes, `volumen ${volumen}`).toBeGreaterThanOrEqual(9); expect(golpes).toBeLessThanOrEqual(11) // 10 pulsos en 5 s
    }
  })
  it('en silencio no hay golpes, y sin audio que leer queda el vaivén', () => {
    const oido = crearOido(); let golpes = 0
    for (let i = 0; i < 300; i++) golpes += oido({ graves: 0, medios: 0, agudos: 0 }, 1 / 60).golpe
    expect(golpes).toBe(0); expect(puedeEscuchar()).toBe(false)
    for (let t = 0; t < 10; t += 0.1) for (const v of Object.values(vaiven(t))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
  })
})

describe('reproductor y permiso para leer el audio', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
  const montar = async (falla: (a: any) => boolean) => {
    vi.resetModules()
    const pedidos: any[] = []
    let audio: any
    vi.stubGlobal('AudioContext', class {}); vi.stubGlobal('HTMLMediaElement', class { captureStream() {} })
    vi.stubGlobal('Audio', class extends EventTarget { paused = true; crossOrigin: any = null; duration = 30; currentTime = 0; src = ''; constructor() { super(); audio = this } play() { pedidos.push(this.crossOrigin); if (falla(this)) return Promise.reject(Object.assign(new Error(), { name: 'NotSupportedError' })); this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve() } pause() { this.paused = true } })
    const { alternarMusica, reproductor } = await import('@/utils/reproductor')
    alternarMusica({ id: 1, itunes_preview_url: 'a.m4a' })
    await new Promise((r) => setTimeout(r))
    return { pedidos, reproductor, audio }
  }
  it('si el servidor no lo da, suena igual', async () => {
    const { pedidos, reproductor } = await montar((a) => a.crossOrigin !== null)
    expect(pedidos).toEqual(['anonymous', null]); expect([reproductor.sonando, reproductor.error]).toEqual([true, false])
  })
  it('si la canción de verdad no carga, avisa y no insiste', async () => {
    const { pedidos, reproductor } = await montar(() => true)
    expect(pedidos).toHaveLength(2); expect([reproductor.sonando, reproductor.error]).toEqual([false, true])
  })
})
