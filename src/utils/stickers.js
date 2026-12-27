/**
 * Stickers de LaU. Los de campus se dibujan aquí, en un lienzo de 96 × 96; `borde` repite la silueta en blanco para que
 * se vean recortados. Los demás (marca, personajes, frases, emojis…) son archivos de public/stickers que hace scripts/stickers.
 * Se usan en el rincón del perfil, en la lluvia al cambiar de tema y en las celebraciones.
 */
import HECHOS from './catalogoStickers'
import { corazon, estrella } from './avatar/forma'
const T = '#15121c'
const D = {
  estrella: ['Estrella', `<path d="${estrella(48, 50, 42, 7)}" fill="#ffd23f"/>`],
  corazon: ['Corazón', `<path d="${corazon(48, 50, 34)}" fill="#ff3d6e"/><path d="M27 40q2-10 11-11" stroke="#ff9cb5" stroke-width="6" fill="none" stroke-linecap="round"/>`],
  rayo: ['Rayo', '<path d="M56 6L18 54h24l-8 36 44-52H52z" fill="#ffd23f"/>'],
  flor: ['Flor', `${[0, 72, 144, 216, 288].map((g) => `<ellipse cx="48" cy="25" rx="15" ry="19" fill="#ff5c8a" transform="rotate(${g} 48 48)"/>`).join('')}<circle cx="48" cy="48" r="13" fill="#ffd23f"/>`],
  luna: ['Luna', '<path d="M60 8a42 42 0 1 0 28 56A34 34 0 0 1 60 8z" fill="#ffd23f"/><circle cx="38" cy="58" r="5" fill="#eeb21f"/><circle cx="54" cy="74" r="4" fill="#eeb21f"/>'],
  arcoiris: ['Arcoíris', '<g fill="none" stroke-width="9"><path d="M10 70a38 38 0 0 1 76 0" stroke="#ff3d6e"/><path d="M19 70a29 29 0 0 1 58 0" stroke="#ffd23f"/><path d="M28 70a20 20 0 0 1 40 0" stroke="#2dd55b"/><path d="M37 70a11 11 0 0 1 22 0" stroke="#0054e9"/></g><path d="M4 80a11 11 0 0 1 12-14 11 11 0 0 1 20 4 8 8 0 0 1-2 14H12a8 8 0 0 1-8-4zM60 80a11 11 0 0 1 12-14 11 11 0 0 1 20 4 8 8 0 0 1-2 14H68a8 8 0 0 1-8-4z" fill="#fff"/>'],
  cerezas: ['Cerezas', '<path d="M34 62Q36 26 66 14Q62 40 66 56" fill="none" stroke="#17a866" stroke-width="6" stroke-linecap="round"/><path d="M66 14q18-6 22 8q-14 8-22-8z" fill="#2dd55b"/><circle cx="31" cy="71" r="18" fill="#ff3d6e"/><circle cx="67" cy="69" r="18" fill="#ff3d6e"/>'],
  pupusa: ['Pupusa', '<ellipse cx="48" cy="58" rx="42" ry="26" fill="#d99a3d"/><ellipse cx="48" cy="52" rx="42" ry="26" fill="#ffd98a"/><g fill="#b46a1f"><ellipse cx="30" cy="48" rx="9" ry="5"/><ellipse cx="60" cy="42" rx="10" ry="5"/><ellipse cx="52" cy="60" rx="8" ry="4"/></g><path d="M80 62q8 2 6 12q-6 6-10-2z" fill="#fff4e2"/>'],
  torogoz: ['Torogoz', '<path d="M30 62Q22 78 14 92M36 66Q32 80 28 92" stroke="#0054e9" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="13" cy="91" r="5" fill="#22c7b8"/><circle cx="27" cy="91" r="5" fill="#22c7b8"/><path d="M26 58C20 30 40 12 60 14C78 16 84 32 76 46C68 64 42 76 26 58z" fill="#22c7b8"/><path d="M50 60C62 58 74 48 76 36C64 40 52 46 44 60z" fill="#ff8a57"/><path d="M30 54C30 38 40 32 52 38C52 52 42 60 30 54z" fill="#0054e9"/><path d="M54 20q12 0 20 8l-16 2z" fill="#15121c"/><circle cx="66" cy="27" r="4" fill="#fff"/><path d="M80 28l14 4-14 5z" fill="#15121c"/>'],
  volcan: ['Volcán', '<path d="M4 84L36 30q12 10 24 0L92 84z" fill="#8a5cf6"/><path d="M36 30q12 10 24 0l8 14q-8 8-14 0q-6 8-12 0q-6 8-14 0z" fill="#ff6b35"/><circle cx="46" cy="16" r="10" fill="#fff"/><circle cx="60" cy="13" r="8" fill="#fff"/><circle cx="34" cy="14" r="6" fill="#fff"/>'],
  camara: ['Cámara', `<rect x="8" y="26" width="80" height="54" rx="12" fill="${T}"/><path d="M34 26l6-11h18l6 11z" fill="${T}"/><circle cx="50" cy="53" r="20" fill="#69abff"/><circle cx="50" cy="53" r="11" fill="#0054e9"/><circle cx="76" cy="38" r="4" fill="#ff3d6e"/>`],
  audifonos: ['Audífonos', '<path d="M16 58C16 8 80 8 80 58" fill="none" stroke="#0054e9" stroke-width="10"/><rect x="6" y="50" width="22" height="36" rx="11" fill="#ff6b35"/><rect x="68" y="50" width="22" height="36" rx="11" fill="#ff6b35"/>'],
  vinilo: ['Vinilo', `<circle cx="48" cy="48" r="42" fill="${T}"/><g fill="none" stroke="#4a4458" stroke-width="2"><circle cx="48" cy="48" r="34"/><circle cx="48" cy="48" r="27"/></g><circle cx="48" cy="48" r="16" fill="#8a2be2"/><circle cx="48" cy="48" r="4" fill="#fff"/><path d="M20 34a32 32 0 0 1 14-14" stroke="#8d84b8" stroke-width="5" fill="none" stroke-linecap="round"/>`],
  casete: ['Casete', `<rect x="6" y="20" width="84" height="56" rx="9" fill="#ff5c8a"/><rect x="16" y="28" width="64" height="28" rx="6" fill="#fff4e2"/><circle cx="34" cy="42" r="8" fill="${T}"/><circle cx="62" cy="42" r="8" fill="${T}"/><path d="M26 76l5-12h34l5 12z" fill="#d93a6c"/>`],
  nota: ['Nota musical', '<path d="M34 70V22l44-10v46" fill="none" stroke="#ff3d6e" stroke-width="9" stroke-linejoin="round"/><ellipse cx="24" cy="72" rx="15" ry="12" fill="#ff3d6e"/><ellipse cx="68" cy="60" rx="15" ry="12" fill="#ff3d6e"/>'],
  taza: ['Café', '<path d="M68 44h6a11 11 0 0 1 0 22h-6" fill="none" stroke="#d9481b" stroke-width="8"/><path d="M12 36h60v28a20 20 0 0 1-20 20H32a20 20 0 0 1-20-20z" fill="#ff6b35"/><ellipse cx="42" cy="36" rx="30" ry="8" fill="#5a2f1d"/><path d="M32 22q-7-7 0-15M50 22q-7-7 0-15" stroke="#c9c2d6" stroke-width="5" fill="none" stroke-linecap="round"/>'],
  libreta: ['Libreta', `<rect x="20" y="8" width="64" height="80" rx="9" fill="#0054e9"/><rect x="34" y="22" width="38" height="20" rx="4" fill="#fff"/><path d="M41 32h24" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M12 24h16M12 40h16M12 56h16M12 72h16" stroke="#c9c2d6" stroke-width="6" stroke-linecap="round"/>`],
  lapiz: ['Lápiz', `<g transform="rotate(40 48 48)"><rect x="37" y="14" width="22" height="54" fill="#ffd23f"/><path d="M37 68h22L48 92z" fill="#ffe3bf"/><path d="M44 83h8l-4 9z" fill="${T}"/><rect x="37" y="4" width="22" height="13" rx="6" fill="#ff8fa3"/></g>`],
  calculadora: ['Calculadora', `<rect x="16" y="5" width="64" height="86" rx="12" fill="#1d2233"/><rect x="25" y="15" width="46" height="18" rx="5" fill="#b8f2cb"/><g fill="#fff"><rect x="25" y="41" width="12" height="11" rx="4"/><rect x="42" y="41" width="12" height="11" rx="4"/><rect x="25" y="58" width="12" height="11" rx="4"/><rect x="42" y="58" width="12" height="11" rx="4"/><rect x="25" y="74" width="29" height="9" rx="4"/></g><g fill="#ff6b35"><rect x="59" y="41" width="12" height="11" rx="4"/><rect x="59" y="58" width="12" height="25" rx="5"/></g>`],
  carne: ['Carné', '<path d="M48 0v18" stroke="#12b76a" stroke-width="10"/><rect x="8" y="18" width="80" height="72" rx="11" fill="#fff4e2"/><path d="M8 36V29a11 11 0 0 1 11-11h58a11 11 0 0 1 11 11v7z" fill="#12b76a"/><circle cx="31" cy="56" r="9" fill="#ff8a57"/><path d="M17 80c0-20 28-20 28 0z" fill="#8a2be2"/><path d="M54 54h24M54 67h17" stroke="#15121c" stroke-width="5" stroke-linecap="round"/>'],
  birrete: ['Birrete', `<path d="M48 18L4 38l44 20 44-20z" fill="${T}"/><path d="M22 48v20q26 18 52 0V48L48 60z" fill="#2c2838"/><path d="M84 42v26" stroke="#ffd23f" stroke-width="5"/><circle cx="84" cy="72" r="7" fill="#ffd23f"/>`],
  foco: ['Idea', `<path d="M48 6a30 30 0 0 1 18 54q-4 4-4 10H34q0-6-4-10A30 30 0 0 1 48 6z" fill="#ffd23f"/><rect x="34" y="72" width="28" height="8" rx="4" fill="#8d84b8"/><rect x="38" y="82" width="20" height="8" rx="4" fill="#8d84b8"/><path d="M38 40l10 8 10-8" stroke="#ff8a2b" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`],
  cohete: ['Cohete', '<g transform="rotate(38 48 48)"><path d="M36 74q12 26 24 0z" fill="#ffd23f"/><path d="M28 52L14 74l18-2zM68 52l14 22-18-2z" fill="#ff3d6e"/><path d="M48 2q24 24 18 72H30Q24 26 48 2z" fill="#fff4e2"/><path d="M48 2q12 12 16 28H32Q36 14 48 2z" fill="#ff3d6e"/><circle cx="48" cy="46" r="10" fill="#0054e9"/></g>'],
  control: ['Control', `<path d="M24 28h48c16 0 24 44 12 48-8 3-13-12-20-12H32c-7 0-12 15-20 12C0 72 8 28 24 28z" fill="#0054e9"/><path d="M30 38v16M22 46h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="62" cy="50" r="5" fill="#ffd23f"/><circle cx="72" cy="42" r="5" fill="#2dd55b"/>`],
  balon: ['Balón', `<circle cx="48" cy="48" r="41" fill="#fff"/><g fill="${T}"><path d="M48 32l15 11-6 18H39l-6-18z"/><path d="M48 7l12 7-12 9-12-9zM87 40l-3 16-12-5 2-14zM9 40l3 16 12-5-2-14zM30 84l-8-13 11-7 8 11zM66 84l8-13-11-7-8 11z"/></g>`],
  gato: ['Gato', `<path d="M14 44L16 10l20 14q12-4 24 0l20-14 2 34q4 40-34 42Q10 84 14 44z" fill="#ff8a57"/><circle cx="34" cy="48" r="6" fill="${T}"/><circle cx="62" cy="48" r="6" fill="${T}"/><path d="M42 60h12l-6 7z" fill="#ff3d6e"/><path d="M48 67q-6 8-12 2M48 67q6 8 12 2M8 58l14 3M88 58l-14 3" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/>`],
  planta: ['Planta', '<path d="M48 60Q46 36 48 20" stroke="#0e7a43" stroke-width="6" fill="none"/><path d="M48 44Q18 44 16 16q28 0 32 28zM48 34Q52 6 82 8q0 28-34 26z" fill="#2dd55b"/><path d="M24 58h48l-6 32H30z" fill="#ff6b35"/><rect x="20" y="52" width="56" height="13" rx="5" fill="#d9481b"/>'],
  dado: ['Dado', `<rect x="12" y="12" width="72" height="72" rx="18" fill="#ff3d6e"/><g fill="#fff"><circle cx="32" cy="32" r="7"/><circle cx="64" cy="64" r="7"/><circle cx="48" cy="48" r="7"/><circle cx="64" cy="32" r="7"/><circle cx="32" cy="64" r="7"/></g>`],
  ojos: ['Ojos', `<ellipse cx="27" cy="48" rx="22" ry="30" fill="#fff"/><ellipse cx="69" cy="48" rx="22" ry="30" fill="#fff"/><circle cx="35" cy="54" r="12" fill="${T}"/><circle cx="77" cy="54" r="12" fill="${T}"/>`],
  sol: ['Sol', `<path d="${estrella(48, 48, 44, 12, 0, 0.72)}" fill="#ff8a2b"/><circle cx="48" cy="48" r="27" fill="#ffd23f"/><path d="M38 44v2M58 44v2M39 56q9 8 18 0" stroke="${T}" stroke-width="5" fill="none" stroke-linecap="round"/>`],
}
const CAMPUS = Object.fromEntries(Object.entries(D).map(([id, [texto]]) => [id, texto]))
/** Las pestañas del catálogo, en orden: { id, texto, stickers: { id: nombre } } */
export const CATEGORIAS = [
  { id: 'lau', texto: 'LaU', stickers: HECHOS.lau }, { id: 'personajes', texto: 'Personajes', stickers: HECHOS.personajes }, { id: 'frases', texto: 'Frases', stickers: HECHOS.frases }, { id: 'emojis', texto: 'Emojis 3D', stickers: HECHOS.emojis },
  { id: 'collage', texto: 'Collage', stickers: HECHOS.collage }, { id: 'campus', texto: 'Campus', stickers: CAMPUS }, { id: 'fe', texto: 'Fe', stickers: HECHOS.fe },
]
export const STICKERS = Object.assign({}, ...CATEGORIAS.map((c) => c.stickers))
const BASE = `${import.meta.env.BASE_URL === './' ? '/' : import.meta.env.BASE_URL}stickers/`
/** Dirección de la imagen de un sticker, o null si se dibuja en el momento */
export const urlSticker = (id) => (STICKERS[id] && !D[id] ? `${BASE}${id}.webp` : null)
const cuerpo = (id) => D[id]?.[1] ?? D.estrella[1]
/** Contenido SVG del sticker con su borde blanco de recorte */
export const pintarSticker = (id) => urlSticker(id) ? `<image href="${urlSticker(id)}" x="-7" y="-7" width="110" height="110" />` : `<g class="borde" fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">${cuerpo(id).replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#fff"').replace(/stroke-width="([\d.]+)"/g, (_, g) => `stroke-width="${+g + 11}"`)}</g>${cuerpo(id)}`
export const CAJA_STICKER = '-7 -7 110 110'

const listos = new Map()
/** El sticker como imagen, para dibujarlo en un canvas. Acepta un id del catálogo o la dirección de uno propio */
export function imagenSticker(id) {
  if (!listos.has(id)) {
    const img = new Image()
    img.src = /^(https?|blob|data):/.test(id) ? id : urlSticker(id) ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CAJA_STICKER}" width="160" height="160">${pintarSticker(id)}</svg>`)}`
    listos.set(id, img)
  }
  return listos.get(id)
}
