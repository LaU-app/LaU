import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agregarRespuesta, contarRespuestas, ordenarRespuestas, quitarRespuesta } from '@/utils/respuestas'
import { encabezado, hace, iniciales, nombreArchivo } from '@/utils/formato'
import { destinoSeguro } from '@/utils/destino'
import { destinoDeAviso, textoDeAviso } from '@/utils/avisos'

vi.mock('@ionic/vue', () => ({ useIonRouter: () => ({}) }))
vi.mock('@/utils/useSesion', () => ({ useSesion: () => ({ user: null, autenticado: false }) }))
vi.mock('@/utils/useCart', () => ({ cart: { count: { value: 0 } } }))
vi.mock('@/utils/useContadores', () => ({ useContadores: () => ({ mensajes: 0, avisos: 0 }) }))
vi.mock('@/services/foroService', () => ({ default: { feed: vi.fn(), novedades: vi.fn(), contexto: vi.fn() } }))
import foro from '@/services/foroService'
import { unir, useFeed, vincularCuenta } from '@/utils/useFeed'
import { resolverRuta } from '@/utils/useNavegacion'

const c = (id: any, extra: any = {}) => ({ id, created_at: `2026-01-0${id}T00:00:00Z`, utilidades_count: 0, children: [], ...extra })

describe('árbol de respuestas', () => {
  const arbol = [c(1, { children: [c(2, { parent_id: 1, children: [c(3, { parent_id: 2 })] })] }), c(4)]
  it('inserta bajo su padre una sola vez y sin mutar lo que se lee', () => {
    const nueva = c(5, { parent_id: 3 })
    const uno = agregarRespuesta(arbol, nueva)
    expect(contarRespuestas(agregarRespuesta(uno, nueva))).toBe(5)
    expect(uno[0].children[0].children[0].children[0].id).toBe(5)
    expect(contarRespuestas(arbol)).toBe(4)
  })
  it('si el padre ya no está, no pierde la respuesta', () => expect(agregarRespuesta(arbol, c(6, { parent_id: 99 })).at(-1).id).toBe(6))
  it('quita una rama completa', () => expect(contarRespuestas(quitarRespuesta(arbol, 2))).toBe(2))
  it('ordena por utilidad y, en empate, por antigüedad', () => {
    const lista = [c(1), c(2, { utilidades_count: 5 }), c(3, { utilidades_count: 5 })]
    expect(ordenarRespuestas(lista, 'utiles').map((x) => x.id)).toEqual([2, 3, 1])
    expect(ordenarRespuestas(lista, 'recientes').map((x) => x.id)).toEqual([3, 2, 1])
  })
})

describe('textos del foro', () => {
  it('usa la primera línea cuando no hay título', () => {
    expect(encabezado({ tipo: 'texto', texto: '¿Quién va?\nA las 4' })).toEqual({ titulo: '¿Quién va?', extracto: 'A las 4' })
    expect(encabezado({ tipo: 'texto', texto: 'a'.repeat(200) }).titulo).toBe('')
  })
  it('tiempos, iniciales y archivos', () => {
    const ahora = Date.parse('2026-03-10T12:00:00Z')
    expect([hace('2026-03-10T11:59:40Z', ahora), hace('2026-03-10 11:22:00', ahora), hace('2026-03-09T08:00:00Z', ahora)]).toEqual(['ahora', '38 min', 'ayer'])
    expect(iniciales('María Fernanda de los Ángeles')).toBe('MF')
    expect(nombreArchivo('1700_Gu%C3%ADa%20final.pdf')).toBe('Guía final.pdf')
  })
  it('después de entrar solo vuelve a pantallas de la app', () => {
    expect(destinoSeguro('/tabs/post/3?respuesta=1')).toBe('/tabs/post/3?respuesta=1')
    for (const malo of ['https://otro.com', '//otro.com', '/\\otro.com', '/tabsotro', undefined, ['/tabs']]) expect(destinoSeguro(malo)).toBe('/tabs/tab1')
  })
  it('un aviso lleva a la respuesta exacta', () => {
    expect(destinoDeAviso({ type: 'utilidad', post_id: 4, data: { comentario_id: 9 } })).toBe('/tabs/post/4?respuesta=9')
    expect(textoDeAviso({ type: 'utilidad', data: { comentario_id: 9 } })).toContain('tu respuesta')
    expect(destinoDeAviso({ type: 'follow', from_user_data: { username: 'ana' } })).toBe('/tabs/perfil/ana')
  })
})

describe('navegación derivada de la ruta', () => {
  it.each([
    ['/tabs/tab1', {}, 'foro', 'inicio'], ['/tabs/post/3', {}, 'foro', 'inicio'], ['/tabs/users', {}, 'foro', 'descubrir'], ['/tabs/chat/8', {}, 'foro', 'chat'],
    ['/tabs/study', { tab: 'progress' }, 'estudio', 'progreso'], ['/tabs/tasks/4', {}, 'estudio', 'tareas'], ['/tabs/marketplace/product/2', {}, 'tienda', 'explorar'], ['/tabs/marketplace/orders', {}, 'tienda', 'apartados'],
  ])('%s', (path, query, modulo, item) => expect(resolverRuta(path, query)).toEqual({ modulo, item }))
  it('distingue el perfil propio del ajeno', () => {
    expect(resolverRuta('/tabs/perfil/Ana', {}, { username: 'Ana' }, 'ana').item).toBe('perfil')
    expect(resolverRuta('/tabs/perfil/beto', {}, { username: 'beto' }, 'ana').item).toBeNull()
  })
})

describe('feed', () => {
  const pagina = (ids: number[], meta = {}) => ({ data: ids.map((id) => ({ id })), meta: { siguiente: null, marca: 'm', estrategia: 'para_vos', ...meta } })
  beforeEach(() => { vi.clearAllMocks(); useFeed().reiniciar() })

  it('une páginas sin repetir', () => expect(unir([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }, { id: 3 }]).map((p: any) => p.id)).toEqual([1, 2, 3]))

  it('los hilos nuevos se cuentan, no se insertan bajo la lectura', async () => {
    vi.mocked(foro.feed).mockResolvedValue(pagina([1, 2]) as any); vi.mocked(foro.novedades).mockResolvedValue(3)
    const f = useFeed()
    await f.cargar(); await f.revisarNovedades()
    expect(f.lista.value.nuevos).toBe(3)
    expect(f.lista.value.hilos.map((h: any) => h.id)).toEqual([1, 2])
  })

  it('publicar inserta una vez y cada vista conserva su lista', async () => {
    vi.mocked(foro.feed).mockResolvedValueOnce(pagina([1]) as any).mockResolvedValueOnce(pagina([5]) as any)
    const f = useFeed()
    await f.cargar(); f.insertar({ id: 9 }); f.insertar({ id: 9 })
    expect(f.lista.value.hilos.map((h: any) => h.id)).toEqual([9, 1])
    f.elegir({ filtro: 'preguntas' }); await vi.waitFor(() => expect(f.lista.value.estado).toBe('listo'))
    f.elegir({ vista: 'para_vos' })
    expect(f.lista.value.hilos.map((h: any) => h.id)).toEqual([9, 1])
    expect(foro.feed).toHaveBeenCalledTimes(2)
  })

  it('si falla la página siguiente conserva lo leído', async () => {
    vi.mocked(foro.feed).mockResolvedValueOnce(pagina([1], { siguiente: 'r:x' }) as any).mockRejectedValueOnce(new Error('sin red'))
    const f = useFeed()
    await f.cargar(); await f.cargarMas()
    expect(f.lista.value.hilos).toHaveLength(1); expect(f.lista.value.error?.message).toBe('sin red'); expect(f.lista.value.siguiente).toBe('r:x')
  })

  it('otra cuenta no hereda el feed anterior', async () => {
    vi.mocked(foro.feed).mockResolvedValue(pagina([1]) as any)
    const f = useFeed(); vincularCuenta(1); await f.cargar()
    vincularCuenta(1); expect(f.lista.value.hilos).toHaveLength(1)
    vincularCuenta(2); expect(f.lista.value.hilos).toHaveLength(0)
  })
})
