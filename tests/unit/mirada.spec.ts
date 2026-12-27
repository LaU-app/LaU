import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { dibujar, radioPupila } from '@/utils/avatar/dibujo'
import { MODELOS } from '@/utils/avatar/rasgos'
import { moverPupila, useMirada } from '@/utils/avatar/mirada'

/** Qué parte del ojo queda blanca, contada punto por punto sobre el huevo de 71 × 47 */
function blanco(x: number, y: number, r: number) {
  let dentro = 0, claro = 0
  for (let i = -71; i <= 71; i += 2) for (let j = -47; j <= 47; j += 2) {
    if ((i / 71) ** 2 + (j / 47) ** 2 > 1) continue
    dentro++
    if (Math.hypot(i - x, j - y) > r) claro++
  }
  return claro / dentro
}
const leer = (ojo: Element) => { const [ox, oy] = (ojo as SVGElement).dataset.ojo!.split(',').map(Number); return [Number(ojo.getAttribute('cx')) - ox, Number(ojo.getAttribute('cy')) - oy, Number(ojo.getAttribute('r'))] as const }
const pintar = (cambios: object) => dibujar({ ...MODELOS[0], ojos: 'grandes', ...cambios }).ojos

describe('pupilas', () => {
  it('mire donde mire, nunca llenan el ojo ni quedan como un punto', () => {
    for (let a = 0; a < 360; a += 10) for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      const x = Math.cos((a * Math.PI) / 180) * 46 * k, y = Math.sin((a * Math.PI) / 180) * 20 * k, b = blanco(x, y, radioPupila(x))
      expect(b, `${a}° ${k}`).toBeGreaterThan(0.3)
      expect(b, `${a}° ${k}`).toBeLessThan(0.66)
    }
  })
  it('al cruzar de un lado al otro el tamaño acompaña a la posición en cada cuadro', () => {
    const caja = document.createElement('div')
    caja.innerHTML = `<svg>${pintar({ mirada: 'izquierda' })}</svg>`
    const ojo = caja.querySelector('.pupila') as SVGElement
    let cuadros = 0
    while (moverPupila(ojo, [44, -3], 0.2)) { const [x, y, r] = leer(ojo); expect(r).toBeCloseTo(radioPupila(x), 1); expect(blanco(x, y, r)).toBeGreaterThan(0.3); if (++cuadros > 200) break }
    expect(cuadros).toBeLessThan(60)
    expect(leer(ojo)[0]).toBeCloseTo(44)
  })
})

describe('seguir el dedo', () => {
  let cuadros: FrameRequestCallback[] = [], ahora = 0
  beforeEach(() => {
    cuadros = []; ahora = 1000
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => cuadros.push(f))
    vi.stubGlobal('cancelAnimationFrame', () => { cuadros = [] })
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.spyOn(performance, 'now').mockImplementation(() => ahora)
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
  const correr = (cadaCuadro = () => {}) => { let n = 0; while (cuadros.length && n++ < 300) { ahora += 16; cuadros.shift()!(ahora); cadaCuadro() } return n }
  const montar = (inicial: string) => {
    const ojos = ref(inicial)
    const w = mount(defineComponent({ setup() { const capa = ref(null); useMirada(capa, ojos); return () => h('svg', { ref: capa, innerHTML: ojos.value }) } }), { attachTo: document.body })
    ;(w.element as HTMLElement).getBoundingClientRect = () => ({ left: 100, top: 100, width: 200, height: 200, bottom: 300, right: 300 }) as DOMRect
    const revisar = () => { for (const o of w.element.querySelectorAll('.pupila')) { const [x, y, r] = leer(o); expect(r).toBeCloseTo(radioPupila(x), 1); expect(blanco(x, y, r)).toBeGreaterThan(0.3) } }
    const apuntar = (x: number, y: number) => { ahora += 60; const e = new Event('pointermove') as any; e.clientX = x; e.clientY = y; window.dispatchEvent(e) }
    return { w, ojos, revisar, apuntar, x: () => leer(w.element.querySelector('.pupila')!)[0] }
  }
  it('sigue, vuelve a su mirada y el bucle se duerme', () => {
    const m = montar(pintar({ mirada: 'izquierda' }))
    correr()
    m.apuntar(900, 200); expect(correr(m.revisar)).toBeLessThan(80); expect(m.x()).toBeGreaterThan(40)
    vi.advanceTimersByTime(2700); correr(m.revisar)
    expect(m.x()).toBeCloseTo(-44); expect(cuadros).toHaveLength(0)
    m.w.unmount()
  })
  it('termina mirando donde quedó el dedo, aunque el gesto haya sido rapidísimo', () => {
    const m = montar(pintar({ mirada: 'frente' }))
    m.apuntar(900, 200); ahora -= 59; m.apuntar(-500, 200); correr(m.revisar)
    expect(m.x()).toBeLessThan(-40)
    m.w.unmount()
  })
  it('reírse o cambiar de mirada mientras sigue el dedo no deja el ojo negro ni la pupila diminuta', async () => {
    const m = montar(pintar({ mirada: 'derecha' }))
    m.apuntar(200, 210); correr(m.revisar)
    m.ojos.value = pintar({ ojos: 'felices' }); await nextTick() // se ríe: no hay pupilas
    m.apuntar(-500, 200); correr()
    for (const mirada of ['derecha', 'frente', 'arriba', 'izquierda']) { m.ojos.value = pintar({ mirada }); await nextTick(); m.revisar(); correr(m.revisar); expect(m.x()).toBeLessThan(-40) }
    m.w.unmount()
  })
})
