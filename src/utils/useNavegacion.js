/** Navegación principal. Todo se deriva de la ruta: módulo, opción activa y si la barra se oculta. */
import { computed, ref } from 'vue'
import { NavigationFailureType, isNavigationFailure, useRoute, useRouter } from 'vue-router'
import { useIonRouter } from '@ionic/vue'
import {
  homeOutline, home, peopleOutline, people, chatbubbleOutline, chatbubble, personOutline, person, notificationsOutline, notifications,
  timerOutline, timer, checkmarkCircleOutline, checkmarkCircle, statsChartOutline, statsChart, podiumOutline, podium,
  storefrontOutline, storefront, cartOutline, cart as cartLleno, receiptOutline, receipt, pricetagsOutline, pricetags, settingsOutline, settings,
} from 'ionicons/icons'
import { cart } from './useCart'
import { useContadores } from './useContadores'
import { useSesion } from './useSesion'
import { fijarRumbo } from './movimiento'

export const FORO = [
  { id: 'inicio', texto: 'Inicio', icono: homeOutline, activo: home, ruta: '/tabs/tab1' },
  { id: 'descubrir', texto: 'Descubrir', icono: peopleOutline, activo: people, ruta: '/tabs/users' },
  { id: 'chat', texto: 'Mensajes', icono: chatbubbleOutline, activo: chatbubble, ruta: '/tabs/chat' },
  { id: 'perfil', texto: 'Perfil', icono: personOutline, activo: person, ruta: '/tabs/perfil/me' },
]
export const AVISOS = { id: 'avisos', texto: 'Avisos', icono: notificationsOutline, activo: notifications, ruta: '/tabs/notifications' }
export const AJUSTES = { id: 'ajustes', texto: 'Ajustes', icono: settingsOutline, activo: settings, ruta: '/tabs/ajustes' }
export const ESTUDIO = [
  { id: 'enfoque', texto: 'Enfoque', icono: timerOutline, activo: timer, ruta: '/tabs/study', query: { tab: 'focus' } },
  { id: 'tareas', texto: 'Tareas', icono: checkmarkCircleOutline, activo: checkmarkCircle, ruta: '/tabs/tasks' },
  { id: 'progreso', texto: 'Progreso', icono: statsChartOutline, activo: statsChart, ruta: '/tabs/study', query: { tab: 'progress' } },
  { id: 'ranking', texto: 'Ranking', icono: podiumOutline, activo: podium, ruta: '/tabs/study', query: { tab: 'ranking' } },
]
export const TIENDA = [
  { id: 'explorar', texto: 'Tienda', icono: storefrontOutline, activo: storefront, ruta: '/tabs/marketplace' },
  { id: 'carrito', texto: 'Carrito', icono: cartOutline, activo: cartLleno, ruta: '/tabs/marketplace/cart' },
  { id: 'apartados', texto: 'Apartados', icono: receiptOutline, activo: receipt, ruta: '/tabs/marketplace/orders' },
  { id: 'vender', texto: 'Mi tienda', icono: pricetagsOutline, activo: pricetags, ruta: '/tabs/marketplace/dashboard' },
]

const ORDEN = ['inicio', 'descubrir', 'chat', 'avisos', 'perfil', 'enfoque', 'tareas', 'progreso', 'ranking', 'explorar', 'carrito', 'apartados', 'vender', 'ajustes']

export function resolverRuta(path, query = {}, params = {}, username = null) {
  const p = path.replace(/\/+$/, '') || '/tabs'
  const en = (base) => p === base || p.startsWith(`${base}/`)
  if (en('/tabs/study')) return { modulo: 'estudio', item: { progress: 'progreso', ranking: 'ranking' }[query.tab] ?? 'enfoque' }
  if (en('/tabs/tasks')) return { modulo: 'estudio', item: 'tareas' }
  if (en('/tabs/marketplace')) {
    return { modulo: 'tienda', item: { cart: 'carrito', orders: 'apartados', dashboard: 'vender', store: 'vender', empresa: 'vender' }[p.split('/')[3]] ?? 'explorar' }
  }
  if (p === '/tabs' || en('/tabs/tab1') || en('/tabs/post')) return { modulo: 'foro', item: 'inicio' }
  if (en('/tabs/users')) return { modulo: 'foro', item: 'descubrir' }
  if (en('/tabs/chat')) return { modulo: 'foro', item: 'chat' }
  if (en('/tabs/notifications')) return { modulo: 'foro', item: 'avisos' }
  if (en('/tabs/ajustes')) return { modulo: 'foro', item: 'ajustes' }
  if (en('/tabs/perfil')) {
    const quien = params.username
    const propio = !quien || quien === 'me' || String(quien).toLowerCase() === String(username).toLowerCase()
    return { modulo: 'foro', item: propio ? 'perfil' : null }
  }
  return { modulo: 'foro', item: null }
}

/* Destino que se está abriendo. Con toques seguidos la ruta todavía es la anterior: manda el último toque. */
let pendiente = null
const atendidos = new WeakSet()
function atender(router) {
  if (!router || atendidos.has(router)) return
  atendidos.add(router)
  router.afterEach((_a, _de, falla) => {
    if (!isNavigationFailure(falla, NavigationFailureType.cancelled)) pendiente = null
  })
}

/** Pantallas de lectura o escritura: en móvil la barra cede su lugar */
const SIN_BARRA = ['PostDetail', 'ChatDetail']
/** Una pantalla puede pedir ese lugar por un rato (al decorar el perfil) */
export const ocultarBarra = ref(false)

export function useNavegacion() {
  const route = useRoute()
  const router = useRouter()
  const ionRouter = useIonRouter()
  atender(router)
  const contadores = useContadores()
  const sesion = useSesion()

  const estado = computed((previo) => (route.path.startsWith('/tabs')
    ? { ...resolverRuta(route.path, route.query, route.params, sesion.user?.username), oculta: SIN_BARRA.includes(route.name) || ocultarBarra.value }
    : previo ?? { modulo: 'foro', item: null, oculta: false }))

  const insignia = (id) => ({ chat: contadores.mensajes, avisos: contadores.avisos, carrito: cart.count.value })[id] ?? 0

  function ir(item) {
    if (pendiente === item.id) return
    if (pendiente && estado.value.item === item.id) {
      pendiente = null
      router.push(route.fullPath) // cancela la que estaba en curso: ya estamos donde se pidió volver
      return
    }
    if (estado.value.item === item.id) {
      const enRaiz = route.path.replace(/\/+$/, '') === item.ruta && Object.entries(item.query ?? {}).every(([k, v]) => (route.query[k] ?? 'focus') === v)
      if (enRaiz) {
        // Tocar de nuevo la pestaña actual: subir (y en Inicio, traer lo nuevo)
        window.dispatchEvent(new CustomEvent('lau-subir', { detail: item.id }))
        return
      }
    }
    pendiente = item.id
    // «forward» conserva viva la pantalla anterior; el lado hacia el que se mueve sale del orden de la barra
    fijarRumbo(ORDEN.indexOf(item.id) - ORDEN.indexOf(estado.value.item) || 1)
    ionRouter.navigate(item.query ? { path: item.ruta, query: item.query } : item.ruta, 'forward', 'push')
  }

  return { estado, insignia, ir }
}
