import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const canales = vi.hoisted(() => ({ oyentes: {} as Record<string, any>, privado: [] as string[], soltados: [] as string[], conexion: null as any }))
vi.mock('@/services/tiempoReal', () => ({
  getEcho: () => ({ private: (n: string) => { canales.privado.push(n); const c = { listen: (e: string, f: any) => { canales.oyentes[e] = f; return c } }; return c }, leave: (n: string) => canales.soltados.push(n) }),
  alCambiarConexion: (f: any) => { canales.conexion = f; f('connecting'); return () => {} }, cerrarTiempoReal: vi.fn(),
}))
const sesion = vi.hoisted(() => ({ autenticado: true, user: { id: 1 } as any }))
vi.mock('@/utils/useSesion', () => ({ useSesion: () => sesion }))
vi.mock('@/utils/useContadores', () => ({ ponerMensajes: vi.fn() }))
vi.mock('@/services/api', () => ({ api: { get: vi.fn(async () => ({ data: { data: { id: 2, name: 'Diego' } } })) } }))
vi.mock('@/services/chatService', () => ({ default: { getContacts: vi.fn(async () => ({ data: [] })), getFavorites: vi.fn(async () => ({ data: [] })), getPage: vi.fn(), sendMessage: vi.fn(), makeSeen: vi.fn(async () => ({})), checkFavorite: vi.fn(async () => ({ data: { is_favorite: false } })), typing: vi.fn(async () => ({})) } }))

import chat from '@/services/chatService'
import { conectarChat, crearConversacion, unirMensajes } from '@/utils/useChat'
import { uuid7 } from '@/utils/uuid'

const m = (id: string, s: number, extra: any = {}) => ({ id, from_id: 2, to_id: 1, body: id, seen: 0, created_at: `2026-01-01T00:00:${String(s).padStart(2, '0')}.000000Z`, ...extra })
const ids = (l: any[]) => l.map((x) => x.id)

describe('unir mensajes', () => {
  it('optimista, HTTP y evento con el mismo id son una fila', () => {
    let l = unirMensajes([], [m('a', 1, { from_id: 1, estado: 'enviando' })])
    l = unirMensajes(l, [m('a', 3, { from_id: 1 })]); l = unirMensajes(l, [m('a', 3, { from_id: 1 })])
    expect(l).toHaveLength(1); expect(l[0].estado).toBeUndefined()
  })
  it('ordena por hora, desempata por id y deja lo pendiente al final', () => {
    expect(ids(unirMensajes([m('z', 1, { estado: 'error' })], [m('c', 5), m('b', 2), m('a', 2)]))).toEqual(['a', 'b', 'c', 'z'])
  })
  it('los ids v7 conservan el orden de envío dentro del mismo segundo', () => {
    const l = Array.from({ length: 5 }, (_, i) => uuid7(1767225600000 + i))
    expect([...l].sort()).toEqual(l); expect(l[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('conversación', () => {
  beforeEach(() => { vi.clearAllMocks(); sesion.user = { id: 1 }; vi.mocked(chat.getPage).mockResolvedValue({ data: [m('a', 1)], has_more: true } as any); window.dispatchEvent(new CustomEvent('lau-cuenta')); conectarChat() })

  it('reintenta con el mismo id y queda un solo mensaje', async () => {
    const { c, cargar, enviar, reintentar } = crearConversacion(2); await cargar()
    vi.mocked(chat.sendMessage).mockRejectedValueOnce(new Error('corte'))
    await enviar('Hola')
    const fallido = c.mensajes.at(-1) as any; expect(fallido.estado).toBe('error')
    vi.mocked(chat.sendMessage).mockImplementation(async (_u: any, body: any, _f: any, id: any) => m(id, 9, { from_id: 1, body }) as any)
    await reintentar(fallido)
    const idsEnviados = vi.mocked(chat.sendMessage).mock.calls.map((x) => x[3]); expect(idsEnviados[0]).toBe(idsEnviados[1])
    expect(c.mensajes.filter((x: any) => x.body === 'Hola')).toHaveLength(1); expect((c.mensajes.at(-1) as any).estado).toBeUndefined()
  })
  it('solo marca visto cuando la conversación está en pantalla', async () => {
    const k = crearConversacion(2); await k.cargar(); expect(chat.makeSeen).not.toHaveBeenCalled()
    k.entrar(); expect(chat.makeSeen).toHaveBeenCalledTimes(1)
    k.salir(); canales.oyentes['.messaging'](m('b', 5)); expect(k.c.mensajes).toHaveLength(1)
  })
  it('recibe solo lo de esa persona y no duplica un evento repetido', async () => {
    const llego = vi.fn(); const k = crearConversacion(2, { alLlegar: llego }); await k.cargar(); k.entrar()
    canales.oyentes['.messaging'](m('x', 3, { from_id: 99 })); canales.oyentes['.messaging'](m('b', 4)); canales.oyentes['.messaging'](m('b', 4))
    expect(ids(k.c.mensajes)).toEqual(['a', 'b']); k.salir()
  })
  it('al reconectar pide lo que faltó', async () => {
    const k = crearConversacion(2); await k.cargar(); k.entrar(); canales.conexion('connected'); vi.mocked(chat.getPage).mockClear()
    canales.conexion('unavailable'); vi.mocked(chat.getPage).mockResolvedValue({ data: [m('a', 1), m('b', 8)], has_more: false } as any); canales.conexion('connected'); await flushPromises()
    expect(ids(k.c.mensajes)).toEqual(['a', 'b']); expect(k.c.hayMas).toBe(true); k.salir()
  })
  it('al cambiar de cuenta suelta el canal y vacía la conversación', async () => {
    const k = crearConversacion(2); await k.cargar(); k.entrar()
    sesion.user = { id: 8 }; window.dispatchEvent(new CustomEvent('lau-cuenta'))
    expect(canales.soltados).toContain('chatify.1'); expect(canales.privado.at(-1)).toBe('chatify.8'); expect(k.c.mensajes).toHaveLength(0)
  })
})
