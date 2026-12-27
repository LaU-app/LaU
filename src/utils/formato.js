/** Tiempos y textos del foro, en español y con la hora local. */
const aFecha = (valor) => {
  if (!valor) return null
  // Laravel puede enviar "YYYY-MM-DD HH:MM:SS" en UTC sin zona
  const texto = typeof valor === 'string' && !/[TZ]/.test(valor) ? `${valor.replace(' ', 'T')}Z` : valor
  const fecha = new Date(texto)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

export function hace(valor, ahora = Date.now()) {
  const fecha = aFecha(valor)
  if (!fecha) return ''
  const min = Math.floor((ahora - fecha.getTime()) / 60000)
  if (min < 1) return 'ahora'
  if (min < 60) return `${min} min`
  if (min < 1440) return `${Math.floor(min / 60)} h`
  if (min < 2880) return 'ayer'
  if (min < 10080) return `${Math.floor(min / 1440)} días`
  const anio = fecha.getFullYear() !== new Date(ahora).getFullYear()
  return fecha.toLocaleDateString('es-SV', { day: 'numeric', month: 'short', ...(anio ? { year: 'numeric' } : {}) })
}

export const fechaLarga = (valor) => aFecha(valor)?.toLocaleString('es-SV', { dateStyle: 'long', timeStyle: 'short' }) ?? ''
export const hora = (valor) => aFecha(valor)?.toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' }) ?? ''

export function diaDeChat(valor, ahora = new Date()) {
  const fecha = aFecha(valor)
  if (!fecha) return ''
  const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dif = Math.round((dia(ahora) - dia(fecha)) / 864e5)
  if (dif <= 0) return 'Hoy'
  if (dif === 1) return 'Ayer'
  return fecha.toLocaleDateString('es-SV', { weekday: 'long', day: 'numeric', month: 'long' })
}

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

/** Título visible de un hilo: el título, o la primera línea si no tiene. */
export function encabezado(post) {
  const cuerpo = (post.texto || post.descripcion || '').trim()
  if (post.titulo?.trim()) return { titulo: post.titulo.trim(), extracto: cuerpo }
  if (post.tipo === 'musica') return { titulo: post.itunes_track_name || 'Una canción', extracto: cuerpo }
  const [primera, ...resto] = cuerpo.split('\n')
  if (primera.length <= 110) return { titulo: primera || 'Publicación', extracto: resto.join('\n').trim() }
  return { titulo: '', extracto: cuerpo }
}

export const nombreArchivo = (ruta) => decodeURIComponent((ruta || 'Archivo').split('/').pop()).replace(/^\d+_/, '')
export const extension = (ruta) => (ruta || '').split('.').pop().toUpperCase().slice(0, 5)
export const iniciales = (nombre) => (nombre || '?').trim().split(/\s+/).filter((p) => p.length > 2 || p === nombre).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?'
export const peso = (bytes) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`)
