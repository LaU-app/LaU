import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearEscena } from '@/utils/fisica'
import { TOPE, partirEstilo, rinconDe } from '@/utils/rincon'

describe('rincón del perfil', () => {
  it('quien no decoró tiene uno armado con sus cosas; quien lo vació, vacío', () => {
    const r = rinconDe({ id: 3, piezas: ['taza', 'no-existe'], intereses: ['Cálculo I'], universidad: { siglas: 'UES' } })
    expect(r.tapa).toBe('morado')
    expect(r.objetos.map((o) => o.valor)).toEqual(expect.arrayContaining(['taza', 'UES', 'Cálculo I']))
    expect(r.objetos.length).toBeLessThanOrEqual(TOPE)
    expect(rinconDe({ id: 3, rincon: { tapa: 'azul', objetos: [] } })).toEqual({ tapa: 'azul', objetos: [] })
  })
  it('ignora stickers, tapas y estilos que esta versión no conoce', () => {
    const r = rinconDe({ rincon: { tapa: 'futura', objetos: [{ id: 'a', tipo: 'sticker', valor: 'futuro' }, { id: 'b', tipo: 'texto', valor: 'Hola' }] } })
    expect(r).toMatchObject({ tapa: 'morado', objetos: [{ id: 'b' }] })
    expect(partirEstilo('globo4')).toEqual({ forma: 'globo', color: 4 })
    expect(partirEstilo('raro99')).toEqual({ forma: 'papel', color: 0 })
  })
})

describe('física de los objetos', () => {
  let cuadros: FrameRequestCallback[] = []
  let ahora = 0
  beforeEach(() => {
    cuadros = []; ahora = 0
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => cuadros.push(f))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.spyOn(performance, 'now').mockImplementation(() => ahora)
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
  /** Corre hasta que el bucle se duerme; devuelve cuántos cuadros hizo */
  const correr = (max = 900) => { let n = 0; while (cuadros.length && n < max) { ahora += 16; cuadros.shift()!(ahora); n++ } return n }
  const montar = (opciones = {}) => {
    const caja = document.createElement('div')
    Object.defineProperties(caja, { clientWidth: { value: 390 }, clientHeight: { value: 370 } })
    const escena = crearEscena(caja, opciones)
    const poner = (id: string, x: number, y: number) => { const el = document.createElement('div'); caja.append(el); return escena.agregar(id, { el, x, y, hw: 33, hh: 33, r: 26 }) }
    return { escena, poner }
  }

  it('cada pieza vuelve a su lugar y el bucle se duerme, también si se guardó pegada al borde', () => {
    const alSoltar = vi.fn(), { escena, poner } = montar({ alSoltar })
    const a = poner('a', 100, 100), b = poner('b', 200, 200)
    escena.ordenar({ a: { x: 60, y: 300, giro: 12 }, b: { x: 389, y: 369, giro: 0 } })
    expect(correr()).toBeLessThan(400)
    expect(cuadros).toHaveLength(0)
    expect(alSoltar).toHaveBeenCalled()
    expect([a.x, a.y, a.giro]).toEqual([60, 300, 12])
    expect(b.x).toBeLessThan(390)
  })
  it('lo lanzado rebota adentro y empuja a lo que toca', () => {
    const { escena, poner } = montar(), a = poner('a', 80, 180), b = poner('b', 200, 180)
    a.vx = 1500
    escena.despertar()
    correr()
    expect(b.x).toBeGreaterThan(210)
    for (const c of [a, b]) { expect(c.x).toBeGreaterThan(0); expect(c.x).toBeLessThan(390) }
  })
})
