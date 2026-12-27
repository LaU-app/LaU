/**
 * Stickers y colores del Marketplace. Mismo lienzo (96 × 96) y mismo borde de recorte que utils/stickers.js,
 * para que un sticker de acá pueda convivir con los del rincón. Los del catálogo general se siguen pidiendo allá.
 */
import { CAJA_STICKER, STICKERS, pintarSticker } from '@/utils/stickers'

const T = '#15121c'
const PIEZAS: Record<string, string> = {
  bolsa: `<path d="M32 34V26a16 16 0 0 1 32 0v8" fill="none" stroke="${T}" stroke-width="7" stroke-linecap="round"/><path d="M14 30h68l6 50a10 10 0 0 1-10 11H18A10 10 0 0 1 8 80z" fill="#8a2be2"/><circle cx="35" cy="54" r="5" fill="#fff"/><circle cx="61" cy="54" r="5" fill="#fff"/><path d="M36 67q12 11 24 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  libros: '<rect x="12" y="66" width="74" height="21" rx="6" fill="#0054e9"/><rect x="24" y="71" width="62" height="11" fill="#fff4e2"/><rect x="6" y="43" width="70" height="21" rx="6" fill="#ff6b35"/><rect x="6" y="48" width="58" height="11" fill="#fff4e2"/><g transform="rotate(-9 50 28)"><rect x="16" y="18" width="70" height="21" rx="6" fill="#2dd55b"/><rect x="28" y="23" width="58" height="11" fill="#fff4e2"/></g>',
  laptop: `<rect x="16" y="14" width="64" height="50" rx="8" fill="${T}"/><rect x="23" y="21" width="50" height="36" rx="3" fill="#69abff"/><path d="M42 31l-8 8 8 8M54 31l8 8-8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 66h88l-5 12a7 7 0 0 1-6 4H15a7 7 0 0 1-6-4z" fill="#b9bfd2"/><rect x="38" y="66" width="20" height="6" rx="3" fill="#8d84b8"/>`,
  escuadra: '<path d="M10 14L74 86H10z" fill="#ff6b35"/><path d="M24 50L44 73H24z" fill="#fff4e2"/><g transform="rotate(24 72 40)"><rect x="63" y="4" width="18" height="52" rx="3" fill="#ffd23f"/><path d="M63 54h18l-9 20z" fill="#ffe3bf"/><path d="M69 66h6l-3 8z" fill="#15121c"/><rect x="63" y="2" width="18" height="10" rx="4" fill="#ff5c8a"/></g>',
  camiseta: '<path d="M32 10L8 24l8 22 12-5v45h40V41l12 5 8-22-24-14q-16 14-32 0z" fill="#ff4f8b"/><path d="M32 10q16 14 32 0l-5-1q-11 7-22 0z" fill="#d42a6e"/><path d="M48 44l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffd23f"/>',
  megafono: `<path d="M22 58l8 28a6 6 0 0 0 6 4h4a6 6 0 0 0 6-8l-7-24z" fill="#0b7a48"/><path d="M10 40a10 10 0 0 1 10-10h18v32H20a10 10 0 0 1-10-10z" fill="#12b76a"/><path d="M36 30L72 8v76L36 62z" fill="#2dd55b"/><rect x="68" y="4" width="10" height="84" rx="5" fill="#fff4e2"/><path d="M84 34l8-6M85 46h9M84 58l8 6" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>`,
  chip: `<path d="M30 6v16M48 6v16M66 6v16M30 74v16M48 74v16M66 74v16M6 30h16M6 48h16M6 66h16M74 30h16M74 48h16M74 66h16" stroke="#c9a227" stroke-width="6" stroke-linecap="round"/><rect x="18" y="18" width="60" height="60" rx="11" fill="#0b7d74"/><rect x="31" y="31" width="34" height="34" rx="6" fill="${T}"/><path d="M50 37L40 50h7l-3 10 12-14h-8z" fill="#ffd23f"/>`,
  canasta: `<path d="M26 40L40 12M70 40L56 12" stroke="${T}" stroke-width="7" stroke-linecap="round"/><path d="M10 40h76l-9 42a9 9 0 0 1-9 7H28a9 9 0 0 1-9-7z" fill="#ff6b35"/><rect x="4" y="34" width="88" height="14" rx="7" fill="#d9481b"/><path d="M34 58v20M48 58v20M62 58v20" stroke="#fff4e2" stroke-width="6" stroke-linecap="round"/>`,
  precio: `<path d="M8 12h36l44 44a8 8 0 0 1 0 11L67 88a8 8 0 0 1-11 0L8 44z" fill="#ffd23f"/><circle cx="25" cy="28" r="7" fill="${T}"/><path d="M62 46q-10-8-15 1c-4 9 14 8 11 17-3 8-12 6-17 0M60 40L44 72" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>`,
  caja: '<path d="M8 38l40 14v40L8 76z" fill="#d99a3d"/><path d="M88 38L48 52v40l40-16z" fill="#b9782a"/><path d="M8 38L48 26l40 12-40 14z" fill="#6b3f16"/><path d="M8 38L-2 24l40-13 10 15zM88 38l10-14-40-13-10 15z" fill="#f0bd6b"/>',
  recibo: '<path d="M18 6h60v80l-10-7-10 8-10-8-10 8-10-8-10 7z" fill="#fffdf5"/><path d="M30 24h36M30 38h36M30 52h20" stroke="#8d84b8" stroke-width="5" stroke-linecap="round"/><path d="M58 60l5 5 9-11" fill="none" stroke="#12b76a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  lupa: `<path d="M60 60l26 26" stroke="${T}" stroke-width="13" stroke-linecap="round"/><circle cx="40" cy="40" r="30" fill="#69abff"/><circle cx="40" cy="40" r="30" fill="none" stroke="#0054e9" stroke-width="9"/><path d="M24 38a17 17 0 0 1 12-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  puesto: `<path d="M16 42v44h64V42" fill="#fff4e2"/><rect x="26" y="58" width="44" height="28" rx="4" fill="#0054e9"/><path d="M12 12h72l8 30H4z" fill="#8a2be2"/><path d="M34 12L28 42h14l2-30zM62 12h-10l2 30h14z" fill="#fff"/><path d="M4 42a11 11 0 0 0 22 0 11 11 0 0 0 22 0 11 11 0 0 0 22 0 11 11 0 0 0 22 0z" fill="#7220c4"/>`,
}

const borde = (cuerpo: string) => `<g fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">${cuerpo.replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#fff"').replace(/stroke-width="([\d.]+)"/g, (_, g) => `stroke-width="${+g + 11}"`)}</g>${cuerpo}`
export { CAJA_STICKER }
/** Sticker propio del Marketplace o, si no existe acá, el de la app */
export const pintarPieza = (id: string): string => (PIEZAS[id] ? borde(PIEZAS[id]) : pintarSticker(id in STICKERS ? id : 'estrella'))

export interface Puesto { pieza: string; color: string; tinta: string; frase: string }
/** Cada categoría es un puesto: su sticker, el color de su toldo y con qué recibe */
const PUESTOS: Record<string, Puesto> = {
  libros: { pieza: 'libros', color: '#0054e9', tinta: '#ffffff', frase: 'Ya los subrayó alguien por vos' },
  tecnologia: { pieza: 'laptop', color: '#2b2350', tinta: '#ffffff', frase: 'Con cargador, esperamos' },
  materiales: { pieza: 'escuadra', color: '#ff6b35', tinta: '#172033', frase: 'Para la entrega que es mañana' },
  ropa: { pieza: 'camiseta', color: '#d42a6e', tinta: '#ffffff', frase: 'Segunda vuelta, mismo estilo' },
  servicios: { pieza: 'megafono', color: '#0b7a48', tinta: '#ffffff', frase: 'Gente que sabe hacer cosas' },
  electronica: { pieza: 'chip', color: '#ffd23f', tinta: '#172033', frase: 'Que no salga humito' },
}
export const TODO: Puesto = { pieza: 'bolsa', color: '#8a2be2', tinta: '#ffffff', frase: '' }
const POR_ICONO: Record<string, string> = { 'cafe-outline': 'taza', 'bicycle-outline': 'rayo', 'musical-notes-outline': 'nota', 'football-outline': 'balon', 'home-outline': 'planta', 'game-controller-outline': 'control', 'brush-outline': 'lapiz', 'book-outline': 'libros', 'laptop-outline': 'laptop', 'construct-outline': 'escuadra', 'shirt-outline': 'camiseta', 'briefcase-outline': 'megafono', 'hardware-chip-outline': 'chip' }
/** Una categoría que el equipo agregue después recibe un sticker por su icono y el morado de LaU */
export const puestoDe = (c?: { slug?: string | null; icon?: string | null } | null): Puesto =>
  (c?.slug && PUESTOS[c.slug]) || { ...TODO, pieza: (c?.icon && POR_ICONO[c.icon]) || (c ? 'caja' : 'bolsa') }
