import { getFullImageUrl } from './imageUtils'
import { MODELOS, completar } from './avatar/rasgos'
import { svgDe } from './avatar/dibujo'

/** Los avatares se dibujan por rasgos (utils/avatar). Cuántos modelos de partida hay: igual que RetratoService::AVATARES en LaUapi. */
export const AVATARES = MODELOS.length
/* La miniatura se cierra sobre la cara y deja asomar el cielo; la silueta de la ficha la acomoda RetratoFicha */
const SILUETA = { modo: 'recorte' }
const CUADRO = { modo: 'recorte', x: 0, y: 0, escala: 1, ventana: { x: 15, y: 60, lado: 168 } }

/** URL de la foto o null. La imagen genérica del servidor cuenta como "sin foto": se muestra el retrato 2D. */
export function fotoDe(user) {
  const url = user?.imagen_url || (user?.imagen ? `/perfiles/${user.imagen}` : null)
  if (!url || /\/(img\.jpg|usuario\.svg)$/.test(url)) return null
  return getFullImageUrl(url)
}

/** Retrato 2D de la cuenta: el que eligió o uno estable según su id, siempre el mismo. */
export function numeroAvatar(user) {
  const elegido = user?.retrato?.avatar
  if (Number.isInteger(elegido) && elegido >= 0 && elegido < AVATARES) return elegido
  const id = Number(user?.id)
  if (Number.isInteger(id) && id > 0) return (id * 7) % AVATARES
  return [...String(user?.username ?? user?.name ?? '')].reduce((n, l) => (n * 31 + l.codePointAt(0)) >>> 0, 5) % AVATARES
}
/** Rasgos completos de la persona: el modelo que le tocó o eligió, con sus cambios */
export const rasgosDe = (user) => completar(numeroAvatar(user), user?.retrato?.rasgos)

const dibujos = new Map()
/** El avatar como imagen. Se guarda por combinación: cien miniaturas iguales son un solo dibujo. */
export function urlAvatar(rasgos, cuadro = true) {
  const clave = `${cuadro ? 'c' : 's'}${Object.values(rasgos).join()}`
  if (!dibujos.has(clave)) dibujos.set(clave, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDe(rasgos, { cuadro }))}`)
  return dibujos.get(clave)
}

/**
 * Qué se dibuja de una persona: su foto con el encuadre que guardó o, si no hay (o no cargó), su avatar.
 * La foto siempre tiene prioridad. silueta: sin fondo, para la ficha recortada. gesto: rasgos que cambian por un momento.
 */
export function imagenDe(user, { fallo = false, silueta = false, gesto = null } = {}) {
  const foto = fallo ? null : fotoDe(user)
  if (foto) return { src: foto, retrato: user?.retrato ?? null, esAvatar: false }
  const rasgos = { ...rasgosDe(user), ...gesto }
  return { src: urlAvatar(rasgos, !silueta), retrato: silueta ? SILUETA : CUADRO, esAvatar: true, fondo: rasgos.fondo, rasgos }
}

export const rutaPerfil = (user) => `/tabs/perfil/${user?.username || user?.id || 'me'}`

/* Un tono estable por persona, con los azules, verdes y naranjas de los cuatro accesos de publicar */
const TONOS = ['foto', 'archivo', 'encuesta']
const lugarTono = (user) => TONOS[(Number(user?.id) || 0) % TONOS.length]
export const tonoSuave = (user) => `var(--lau-${lugarTono(user)}-suave)`
export const tonoVivo = (user) => `var(--lau-${lugarTono(user)})`
