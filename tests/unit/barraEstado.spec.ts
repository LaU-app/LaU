import { afterEach, describe, expect, it } from 'vitest'
import { arribaEsOscuro } from '@/utils/barraEstado'

describe('barra de estado', () => {
  const conCapas = (...colores: string[]) => {
    const L = colores.map((c) => { const e = document.createElement('div'); e.style.backgroundColor = c; document.body.append(e); return e })
    return arribaEsOscuro({ elementsFromPoint: () => L } as unknown as Document)
  }
  afterEach(() => { document.body.innerHTML = '' })
  it('mira el primer color sólido que hay arriba y se salta lo transparente', () => {
    expect(conCapas('transparent', 'rgba(255, 255, 255, 0.2)', 'rgb(44, 36, 102)', 'rgb(255, 255, 255)')).toBe(true)
    expect(conCapas('', 'rgb(255, 210, 63)', 'rgb(0, 0, 0)')).toBe(false)
    expect(conCapas('transparent')).toBeNull()
  })
})
