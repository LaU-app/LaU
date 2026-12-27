import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

vi.mock('@/services/foroService', () => ({ default: { marcarUtil: vi.fn(), guardar: vi.fn() } }))
vi.mock('@/utils/useAvisos', () => ({ avisar: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
const sesion = vi.hoisted(() => ({ autenticado: true, user: { id: 7 } }))
vi.mock('@/utils/useSesion', () => ({ useSesion: () => sesion }))

import foro from '@/services/foroService'
import AccionUtil from '@/components/lau/AccionUtil.vue'
import { avisar } from '@/utils/useAvisos'
import { alCambiarContenido, alternarGuardado, alternarUtil } from '@/utils/useUtilidad'

const hilo = (extra = {}) => reactive({ id: 1, user_id: 2, user_marco_util: false, utilidades_count: 3, ...extra })
const pendiente = () => { let listo: any, falla: any; const promesa = new Promise((a, b) => { listo = a; falla = b }); return { promesa, listo, falla } }

describe('«Me sirve»', () => {
  afterEach(() => vi.clearAllMocks())

  it('cambia al instante y adopta el conteo del servidor', async () => {
    const h = hilo(), p = pendiente()
    const enviar = vi.fn(() => p.promesa)
    const fin = alternarUtil(h, 'hilo', { enviar } as any)
    expect([h.user_marco_util, h.utilidades_count]).toEqual([true, 4])
    p.listo({ marcada: true, utilidades_count: 9 }) // otras personas marcaron mientras tanto
    expect(await fin).toMatchObject({ ok: true })
    expect([h.user_marco_util, h.utilidades_count]).toEqual([true, 9])
  })

  it('un doble toque rápido no deja peticiones cruzadas: gana el último estado', async () => {
    const h = hilo(), primera = pendiente()
    const enviar = vi.fn().mockReturnValueOnce(primera.promesa).mockResolvedValue({ marcada: false, utilidades_count: 3 })
    alternarUtil(h, 'hilo', { enviar })
    const fin = alternarUtil(h, 'hilo', { enviar })
    expect([h.user_marco_util, h.utilidades_count]).toEqual([false, 3])
    expect(enviar).toHaveBeenCalledTimes(1)
    primera.listo({ marcada: true, utilidades_count: 4 })
    await fin
    expect(enviar.mock.calls.map((c) => c[2])).toEqual([true, false])
    expect([h.user_marco_util, h.utilidades_count]).toEqual([false, 3])
  })

  it('tres toques terminan marcados con una sola petición', async () => {
    const h = hilo(), p = pendiente()
    const enviar = vi.fn(() => p.promesa)
    alternarUtil(h, 'hilo', { enviar } as any); alternarUtil(h, 'hilo', { enviar } as any)
    const fin = alternarUtil(h, 'hilo', { enviar } as any)
    p.listo({ marcada: true, utilidades_count: 4 })
    await fin
    expect(enviar).toHaveBeenCalledTimes(1)
    expect(h.user_marco_util).toBe(true)
  })

  it('si falla revierte estado y contador, también en las otras copias', async () => {
    const h = hilo({ user_marco_util: true, utilidades_count: 1 }), avisos: any[] = []
    const soltar = alCambiarContenido((c: any) => avisos.push(c.cambios))
    const r = await alternarUtil(h, 'hilo', { enviar: vi.fn().mockRejectedValue(new Error('sin red')) })
    soltar()
    expect(r.ok).toBe(false)
    expect([h.user_marco_util, h.utilidades_count]).toEqual([true, 1])
    expect(avisos.at(-1)).toEqual({ user_marco_util: true, utilidades_count: 1 })
  })

  it('guardar también se revierte si falla', async () => {
    const h = hilo({ user_guardo: false })
    expect((await alternarGuardado(h, { enviar: vi.fn().mockRejectedValue(new Error('x')) } as any)).ok).toBe(false)
    expect((h as any).user_guardo).toBe(false)
  })

  it('no celebra al pintar una lista ya marcada; solo al tocar', async () => {
    const animate = vi.fn(() => ({ cancel: vi.fn() }))
    ;(Element.prototype as any).animate = animate
    ;(window as any).matchMedia = () => ({ matches: false })
    vi.mocked(foro.marcarUtil).mockResolvedValue({ marcada: true, utilidades_count: 4 })
    mount(AccionUtil, { props: { contenido: hilo({ user_marco_util: true }) } })
    expect(animate).not.toHaveBeenCalled()
    const w = mount(AccionUtil, { props: { contenido: hilo() } })
    await w.get('button').trigger('click')
    expect(animate).toHaveBeenCalled()
    expect(w.get('button').attributes('aria-pressed')).toBe('true')
    // Con movimiento reducido el estado cambia igual, sin animación
    animate.mockClear(); (window as any).matchMedia = () => ({ matches: true })
    const q = mount(AccionUtil, { props: { contenido: hilo() } })
    await q.get('button').trigger('click')
    expect(animate).not.toHaveBeenCalled()
    expect(q.get('button').attributes('aria-pressed')).toBe('true')
    delete (Element.prototype as any).animate
  })

  it('en lo propio informa en vez de ofrecer un botón', async () => {
    expect(mount(AccionUtil, { props: { contenido: hilo({ user_id: 7 }) } }).find('button').exists()).toBe(false)
    vi.mocked(foro.marcarUtil).mockRejectedValue(new Error('No hay conexión con LaU.'))
    const w = mount(AccionUtil, { props: { contenido: hilo() } })
    await w.get('button').trigger('click'); await flushPromises()
    expect(avisar).toHaveBeenCalledWith('No hay conexión con LaU.', { error: true })
    expect(w.get('button').attributes('aria-pressed')).toBe('false')
  })
})
