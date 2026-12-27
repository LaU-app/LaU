import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const disco = vi.hoisted(() => new Map<string, any>())
vi.mock('localforage', () => ({ default: { createInstance: () => ({ getItem: async (k: string) => disco.get(k) ?? null, setItem: async (k: string, v: any) => { disco.set(k, structuredClone(v)) }, removeItem: async (k: string) => { disco.delete(k) } }) } }))
const cuenta = vi.hoisted(() => ({ id: 1 as number | null }))
vi.mock('@/services/auth', () => ({ AuthService: { getUser: () => (cuenta.id ? { id: cuenta.id } : null) } }))
vi.mock('@/services/foroService', () => ({ default: { publicar: vi.fn(), publicarEncuesta: vi.fn(), feed: vi.fn(), novedades: vi.fn(), contexto: vi.fn() } }))

let b: any, p: any, foro: any
const cambiarA = async (id: number | null) => { cuenta.id = id; window.dispatchEvent(new Event('study-account-changed')); await flushPromises() }
beforeEach(async () => {
  vi.resetModules(); vi.clearAllMocks(); disco.clear(); cuenta.id = 1
  b = await import('@/utils/useBorrador'); p = await import('@/utils/usePublicar'); foro = (await import('@/services/foroService')).default
  b.useBorrador(); await flushPromises()
})

describe('borrador por cuenta', () => {
  it('otra sesión no ve el borrador y la primera lo recupera', async () => {
    const { borrador, guardarYa } = b.useBorrador()
    borrador.texto = 'Duda privada de la cuenta 1'; await guardarYa()
    await cambiarA(2)
    expect(borrador.texto).toBe('')
    borrador.texto = 'De la cuenta 2'; await guardarYa()
    await cambiarA(1)
    expect(borrador.texto).toBe('Duda privada de la cuenta 1')
    expect(disco.get('cuenta:2').texto).toBe('De la cuenta 2')
    await cambiarA(null)
    expect(borrador.texto).toBe('')
  })
  it('descartar lo borra del dispositivo', async () => {
    const { borrador, guardarYa, descartarBorrador } = b.useBorrador()
    borrador.titulo = 'x'; await guardarYa(); expect(disco.size).toBe(1)
    await descartarBorrador(); expect(disco.size).toBe(0); expect(borrador.titulo).toBe('')
  })
})

describe('publicar', () => {
  it('explica qué falta en cada tipo', () => {
    const base = { tipo: 'texto', titulo: '', texto: '', opciones: ['', ''], foto: null, archivo: null, cancion: null }
    expect(p.queFalta(base)).toMatch(/Escribí algo/)
    expect(p.queFalta({ ...base, tipo: 'foto' })).toMatch(/foto/)
    expect(p.queFalta({ ...base, tipo: 'archivo', archivo: {}, texto: 'a'.repeat(501) })).toMatch(/500/)
    expect(p.queFalta({ ...base, tipo: 'encuesta', titulo: '¿Sí?', opciones: ['Sí', ' '] })).toMatch(/dos opciones/)
    expect(p.queFalta({ ...base, tipo: 'encuesta', titulo: '¿Sí?', opciones: ['Sí', 'No'] })).toBeNull()
  })
  it('envía audiencia, materia y un uuid', () => {
    const f = p.comoFormulario({ tipo: 'foto', titulo: ' Hola ', texto: 'x', materia: 'Cálculo I', visibility: 'followers', client_uuid: 'u1', foto: new File(['a'], 'a.png', { type: 'image/png' }) })
    expect(Object.fromEntries([...f.entries()].filter(([, v]: any) => typeof v === 'string'))).toEqual({ tipo: 'imagen', client_uuid: 'u1', visibility: 'followers', titulo: 'Hola', materia: 'Cálculo I', descripcion: 'x' })
    expect(f.get('imagen')).toBeInstanceOf(File)
  })
  it('un doble toque envía una vez; el reintento usa el mismo uuid y no pierde el borrador', async () => {
    const { borrador } = b.useBorrador(); const { enviar } = p.usePublicar()
    borrador.texto = 'Pregunta'
    foro.publicar.mockRejectedValueOnce(new Error('sin red'))
    const [uno, dos] = await Promise.all([enviar(), enviar()])
    expect(foro.publicar).toHaveBeenCalledTimes(1); expect(uno.ok).toBe(false); expect(dos.error).toBeNull()
    expect(borrador.texto).toBe('Pregunta')
    foro.publicar.mockResolvedValueOnce({ id: 5 })
    expect((await enviar()).hilo).toEqual({ id: 5 })
    const ids = foro.publicar.mock.calls.map((c: any) => c[0].get('client_uuid'))
    expect(ids[0]).toBe(ids[1]); expect(borrador.texto).toBe(''); expect(borrador.client_uuid).not.toBe(ids[0])
  })
})
