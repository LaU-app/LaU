import { beforeEach, describe, expect, it } from 'vitest'
import casos from './fixtures/reloj-mesa.json'
import { enReloj, momentoDe, momentoDeMesa } from '@/utils/mesa/reloj'
import { ahoraServidor, anotarHora, olvidarHora } from '@/utils/mesa/horaServidor'
import { asientos, enSuLugar } from '@/utils/mesa/asientos'
import { BROTES, FLORES, floresDe, segundosEnVivo } from '@/utils/mesa/arbol'
import { decidir } from '@/utils/mesa/cronometro'
import { estadoDe, nombreCorto } from '@/utils/mesa/estado'
import { FRASES, GESTOS } from '@/utils/mesa/gestos'
import { fixedDeadline } from '@/utils/studyTimer'
import { quoteFor } from '@/utils/studyQuotes'
import { STICKERS } from '@/utils/stickers'

const T0 = 1_800_000_000_000
const momento = (fase: string, extra = {}) => ({ fase, bloque: 1, empieza: T0, termina: T0 + 1500000, ...extra }) as any
const miembro = (extra = {}) => ({ id: 1, name: 'Ana María', username: 'ana', imagen_url: null, tema: null, pausa: false, visto_en: new Date(T0).toISOString(), enfocado_desde: null, enfocado_hasta: null, segundos: 0, ...extra }) as any

describe('reloj de la mesa', () => {
  it.each(casos.map((c) => [`${c.ritmo.enfoque / 60}/${c.ritmo.corto / 60}/${c.ritmo.largo / 60}×${c.ritmo.ciclos} a los ${c.a_los} s: ${c.fase} ${c.bloque}`, c] as const))('%s', (_, c) => {
    const r = c.ritmo, m = momentoDe(T0, { enfoque: r.enfoque / 60, corto: r.corto / 60, largo: r.largo / 60, ciclos: r.ciclos }, T0 + c.a_los * 1000)
    expect(m).toEqual({ fase: c.fase, bloque: c.bloque, empieza: T0 + c.empieza * 1000, termina: T0 + c.termina * 1000 })
  })
  it('detenida no tiene momento, y el tiempo se redondea hacia arriba', () => {
    expect(momentoDeMesa({ empezo_en: null, ritmo: { enfoque: 25, corto: 5, largo: 15, ciclos: 4 } }, T0)).toBeNull()
    expect([enReloj(1500000), enReloj(59001), enReloj(1), enReloj(-5)]).toEqual(['25:00', '01:00', '00:01', '00:00'])
  })
})

describe('hora del servidor', () => {
  beforeEach(olvidarHora)
  it('corrige un teléfono atrasado y se queda con la medida más precisa', () => {
    const ya = Date.now(), servidor = (ms: number) => new Date(ya + 90000 + ms).toISOString()
    anotarHora(servidor(50), ya, ya + 100)
    expect(Math.abs(ahoraServidor() - Date.now() - 90000)).toBeLessThan(5)
    anotarHora(servidor(1900), ya, ya + 2000) // respuesta lenta: se ignora
    expect(Math.abs(ahoraServidor() - Date.now() - 90000)).toBeLessThan(5)
    anotarHora(undefined, ya, ya); anotarHora('nada', ya, ya)
    expect(Math.abs(ahoraServidor() - Date.now() - 90000)).toBeLessThan(5)
  })
})

describe('lugares', () => {
  it('caben de uno a ocho, parejos a los lados y sin tapar el tiempo', () => {
    for (let n = 1; n <= 8; n++) {
      const L = asientos(n)
      expect(L).toHaveLength(n)
      L.forEach((a, i) => { const e = L[n - 1 - i]; expect(a.x).toBeCloseTo(-e.x); expect(a.y).toBeCloseTo(e.y); expect(Math.abs(a.x) + a.ancho / 2).toBeLessThan(1.62) })
      for (let i = 1; i < n; i++) expect(Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y), `${n} personas`).toBeGreaterThan(L[i].ancho * 0.62)
    }
  })
  it('quien mira queda al centro y nadie se pierde', () => {
    for (const ids of [[7], [1, 7], [1, 2, 7], [1, 2, 3, 7], [7, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6, 8, 7]]) {
      const L = enSuLugar(ids.map((id) => ({ id })), 7)
      expect(L.map((p) => p!.id).sort()).toEqual([...ids].sort())
      expect(L[Math.floor((ids.length - 1) / 2)]!.id).toBe(7)
    }
  })
})

describe('maquilishuat', () => {
  it('florece con el tiempo de todos y tiene un tope', () => {
    expect([floresDe(0), floresDe(239), floresDe(240), floresDe(1e6)]).toEqual([0, 0, 1, FLORES])
    expect(BROTES).toHaveLength(FLORES)
    for (const b of BROTES) { expect(b.x).toBeGreaterThan(0); expect(b.x).toBeLessThan(400); expect(b.y).toBeGreaterThan(0); expect(b.y).toBeLessThan(170) }
  })
  it('suma en vivo solo a quien está en un bloque', () => {
    const desde = new Date(T0).toISOString(), hasta = new Date(T0 + 1500000).toISOString(), mesa = { segundos: 100, miembros: [miembro({ enfocado_desde: desde, enfocado_hasta: hasta }), miembro({ enfocado_desde: new Date(T0 + 40000).toISOString(), enfocado_hasta: hasta }), miembro({ enfocado_desde: desde, enfocado_hasta: hasta, pausa: true }), miembro()] }
    expect(segundosEnVivo(mesa, T0 + 60000)).toBe(180) // 60 de quien empezó puntual y 20 de quien llegó tarde
    expect(segundosEnVivo(mesa, T0 + 9e6)).toBe(100 + 1500 + 1460) // después de la hora no sigue sumando
  })
})

describe('tu temporizador y el de la mesa', () => {
  const timer = (extra = {}) => ({ session: null, status: 'idle', phase: 'focus', startUuid: null, pending: null, deadline: null, ...extra }) as any
  const deMesa = { ends_at: new Date(T0 + 1500000).toISOString() }, propia = { ends_at: null }
  it.each([
    ['empieza el bloque', momento('enfoque'), timer(), false, 'empezar'],
    ['ya estuvo en este bloque', momento('enfoque'), timer(), true, null],
    ['ya está corriendo', momento('enfoque'), timer({ session: deMesa, status: 'running' }), false, null],
    ['tiene un enfoque propio: no se toca', momento('enfoque'), timer({ session: propia, status: 'running' }), false, null],
    ['venía de un descanso propio', momento('enfoque'), timer({ phase: 'short_break', status: 'running' }), false, 'dejar-descanso'],
    ['hay un bloque sin guardar', momento('enfoque'), timer({ pending: {} }), false, null],
    ['sigue en otro dispositivo', momento('enfoque'), timer({ session: deMesa, status: 'recovery' }), false, null],
    ['cuenta regresiva', momento('cuenta'), timer(), false, null],
    ['descanso con el bloque en pausa', momento('corto'), timer({ session: deMesa, status: 'paused' }), true, 'cerrar'],
    ['terminó el bloque: cierra solo', momento('corto'), timer({ session: deMesa, status: 'running' }), true, null],
    ['arranca otra ronda', momento('cuenta'), timer({ session: deMesa, status: 'running' }), true, 'cerrar'],
    ['detuvieron la mesa', null, timer({ session: deMesa, status: 'running' }), true, 'cerrar'],
    ['descanso con un enfoque propio', momento('corto'), timer({ session: propia, status: 'running' }), true, null],
  ])('%s', (_, m, t, yaEstuvo, paso) => { expect(decidir({ momento: m, timer: t, yaEstuvo })).toBe(paso) })
  it('el fin es la hora de la mesa, corregida por el reloj del dispositivo', () => {
    expect(fixedDeadline(deMesa, 90000)).toBe(T0 + 1500000 - 90000)
    expect(fixedDeadline(propia, 0)).toBeNull(); expect(fixedDeadline(null, 0)).toBeNull()
  })
})

describe('personas y gestos', () => {
  it('con el teléfono bloqueado sigue en enfoque; sin señales, su lugar se ve vacío', () => {
    const tarde = T0 + 600000, hasta = new Date(T0 + 1500000).toISOString()
    expect(estadoDe(miembro({ enfocado_hasta: hasta }), momento('enfoque'), tarde)).toBe('enfoque')
    expect(estadoDe(miembro({ enfocado_hasta: hasta, pausa: true }), momento('enfoque'), tarde)).toBe('pausa')
    expect(estadoDe(miembro(), momento('enfoque'), tarde)).toBe('ausente')
    expect(estadoDe(miembro(), momento('corto'), T0 + 1000)).toBe('descanso')
    expect(estadoDe(miembro(), null, T0 + 1000)).toBe('presente')
    expect(nombreCorto('  Ana María ')).toBe('Ana')
  })
  it('cada gesto tiene su dibujo y ninguno se repite', () => {
    for (const g of GESTOS) expect(STICKERS[g.sticker], g.tipo).toBeTruthy()
    const tipos = [...GESTOS, ...FRASES].map((g) => g.tipo)
    expect(new Set(tipos).size).toBe(tipos.length)
  })
  it('toda la mesa lee la misma frase en el mismo bloque', () => {
    expect(quoteFor('KTR4WN:1')).toBe(quoteFor('KTR4WN:1'))
    expect(new Set(Array.from({ length: 40 }, (_, i) => quoteFor(`KTR4WN:${i}`).quote)).size).toBeGreaterThan(15)
  })
})
