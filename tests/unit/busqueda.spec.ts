import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearBusqueda } from '@/utils/useBusqueda'
import { mascaraAAlfa } from '@/utils/recorteFondo'
import { compartirPeticion } from '@/utils/compartirPeticion'

describe('búsqueda', () => {
  beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers())
  const r = (ids: number[], hayMas = false) => ({ data: ids.map((id) => ({ id })), hayMas })

  it('espera a que se deje de escribir', async () => {
    const buscar = vi.fn(async () => r([1])); const k = crearBusqueda(buscar as any)
    k.pedir('c'); k.pedir('ca'); k.pedir('cal'); await vi.advanceTimersByTimeAsync(299); expect(buscar).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1); expect(buscar.mock.calls.map((c: any) => c[0])).toEqual(['cal']); expect(k.b.estado).toBe('listo')
  })
  it('descarta la respuesta vieja que llega tarde y cancela su petición', async () => {
    const señales: AbortSignal[] = []
    const buscar = vi.fn((q: string, _p: number, s: AbortSignal) => { señales.push(s); return new Promise((ok) => setTimeout(() => ok(r([q === 'lenta' ? 1 : 2])), q === 'lenta' ? 900 : 50)) })
    const k = crearBusqueda(buscar as any, { espera: 10 })
    k.pedir('lenta'); await vi.advanceTimersByTimeAsync(20); k.pedir('rapida'); await vi.advanceTimersByTimeAsync(2000)
    expect(k.b.items.map((x: any) => x.id)).toEqual([2]); expect(señales[0].aborted).toBe(true)
  })
  it('pagina sin repetir y no mezcla páginas de otra búsqueda', async () => {
    const buscar = vi.fn(async (_q: string, p: number) => { await new Promise((ok) => setTimeout(ok, 100)); return p === 1 ? r([1, 2], true) : r([2, 3]) })
    const k = crearBusqueda(buscar as any); k.pedir('a', { ya: true }); await vi.advanceTimersByTimeAsync(100)
    const mas = k.mas(); await vi.advanceTimersByTimeAsync(100); await mas; expect(k.b.items.map((x: any) => x.id)).toEqual([1, 2, 3]); expect(k.b.hayMas).toBe(false)
    k.pedir('b', { ya: true }); await vi.advanceTimersByTimeAsync(100); const tarde = k.mas(); k.pedir('c', { ya: true }); await vi.advanceTimersByTimeAsync(300); await tarde
    expect(k.b.items.map((x: any) => x.id)).toEqual([1, 2])
  })
  it('un fallo se puede reintentar', async () => {
    const buscar = vi.fn().mockRejectedValueOnce(new Error('sin red')).mockResolvedValue(r([4])); const k = crearBusqueda(buscar)
    await k.pedir('x', { ya: true }); expect(k.b.estado).toBe('error'); await k.reintentar(); expect(k.b.items).toHaveLength(1)
  })
})

describe('tema', () => {
  const montar = async (datos: Record<string, string>, oscuroSistema = false) => {
    vi.resetModules(); localStorage.clear(); document.documentElement.className = ''; Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v))
    let alCambiar: any; (window as any).matchMedia = () => ({ matches: oscuroSistema, addEventListener: (_: string, f: any) => (alCambiar = f) })
    const t = await import('@/utils/useTema'); return { ...t.useTema(), sistema: (m: boolean) => alCambiar({ matches: m }) }
  }
  const oscuro = () => document.documentElement.classList.contains('ion-palette-dark')
  it('respeta la preferencia anterior y la migra al elegir', async () => {
    const t = await montar({ darkMode: 'true' }); expect(t.tema.value).toBe('oscuro'); expect(oscuro()).toBe(true)
    t.elegirTema('claro'); expect(oscuro()).toBe(false); expect([localStorage.getItem('lau_tema'), localStorage.getItem('darkMode')]).toEqual(['claro', null])
  })
  it('Sistema sigue al dispositivo; una elección explícita no', async () => {
    const t = await montar({}, false); expect(t.tema.value).toBe('sistema'); t.sistema(true); expect(oscuro()).toBe(true)
    t.elegirTema('claro'); t.sistema(true); expect(oscuro()).toBe(false)
  })
})

describe('utilidades', () => {
  it('la máscara suaviza el borde, ubica a la persona y rechaza fotos sin nadie', () => {
    const w = 10, h = 10, conf = new Float32Array(100).map((_, i) => (i % w >= 3 && i % w <= 6 && i >= 20 ? 1 : 0)), px = new Uint8ClampedArray(400)
    const r = mascaraAAlfa(conf, w, h, px); expect(r).toEqual({ hayPersona: true, caja: { x: 3, y: 2, ancho: 4, alto: 8 } }); expect([px[3], px[(25 * 4) + 3]]).toEqual([0, 255])
    expect(mascaraAAlfa(new Float32Array(100), w, h, px).hayPersona).toBe(false)
  })
  it('dos pedidos iguales comparten una consulta y un fallo no queda pegado', async () => {
    const pedir = vi.fn(async () => 1); await Promise.all([compartirPeticion('k', pedir), compartirPeticion('k', pedir)]); expect(pedir).toHaveBeenCalledTimes(1)
    const falla = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(2); await expect(compartirPeticion('f', falla)).rejects.toThrow(); expect(await compartirPeticion('f', falla)).toBe(2)
  })
})
