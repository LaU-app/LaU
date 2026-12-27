/** Publicar el borrador. Lo usan la caja rápida y el editor: un envío a la vez y el mismo uuid en cada reintento. */
import { computed, reactive, toRefs } from 'vue'
import foro from '@/services/foroService'
import { LIMITES, useBorrador } from './useBorrador'
import { useFeed } from './useFeed'

const envio = reactive({ publicando: false, avance: null })
let control = null

/** Qué falta para poder publicar (null si está listo) */
export function queFalta(b) {
  const largo = b.texto.length
  if (b.tipo === 'encuesta') {
    if (!b.titulo.trim()) return 'Escribí la pregunta de la encuesta.'
    if (b.titulo.length > LIMITES.pregunta) return `La pregunta admite ${LIMITES.pregunta} caracteres.`
    if (b.opciones.filter((o) => o.trim()).length < 2) return 'Agregá al menos dos opciones.'
    return null
  }
  if (b.tipo === 'texto') return b.texto.trim() || b.titulo.trim() ? null : 'Escribí algo para publicar.'
  if (b.tipo === 'foto' && !b.foto) return 'Elegí una foto.'
  if (b.tipo === 'archivo' && !b.archivo) return 'Elegí un archivo.'
  if (b.tipo === 'musica' && !b.cancion) return 'Elegí una canción.'
  return largo > LIMITES.descripcion ? `Con adjunto, el texto admite ${LIMITES.descripcion} caracteres (llevás ${largo}).` : null
}

export function comoFormulario(b) {
  const f = new FormData()
  const poner = (k, v) => v !== null && v !== undefined && v !== '' && f.append(k, v)
  f.append('tipo', { foto: 'imagen', musica: 'musica', archivo: 'archivo' }[b.tipo] ?? 'texto')
  f.append('client_uuid', b.client_uuid)
  f.append('visibility', b.visibility)
  poner('titulo', b.titulo.trim())
  poner('materia', b.materia.trim())
  poner(b.tipo === 'texto' ? 'texto' : 'descripcion', b.texto.trim())
  if (b.tipo === 'foto') f.append('imagen', b.foto, b.foto.name || 'foto.jpg')
  if (b.tipo === 'archivo') f.append('archivo', b.archivo, b.archivo.name || 'archivo')
  if (b.tipo === 'musica') {
    const c = b.cancion
    const artista = c.artistName || ''
    const cancion = c.trackName || ''
    poner('itunes_track_id', c.trackId)
    poner('itunes_track_name', cancion)
    poner('itunes_artist_name', artista)
    poner('itunes_collection_name', c.collectionName)
    poner('itunes_artwork_url', c.artworkUrl100?.replace('100x100bb', '600x600bb'))
    poner('itunes_preview_url', c.previewUrl)
    poner('itunes_track_view_url', c.trackViewUrl)
    poner('itunes_track_time_millis', c.trackTimeMillis)
    poner('itunes_primary_genre_name', c.primaryGenreName)
    poner('spotify_web_url', `https://open.spotify.com/search/${encodeURIComponent(`${cancion} ${artista}`)}`)
    poner('artist_search_term', artista)
    poner('track_search_term', cancion)
  }
  return f
}

export function usePublicar() {
  const { borrador, descartarBorrador } = useBorrador()
  const { insertar } = useFeed()

  async function enviar() {
    if (envio.publicando) return { ok: false, error: null } // doble toque
    const falta = queFalta(borrador)
    if (falta) return { ok: false, error: new Error(falta) }
    envio.publicando = true
    envio.avance = null
    control = new AbortController()
    try {
      if (borrador.tipo === 'encuesta') {
        const encuesta = await foro.publicarEncuesta({
          question: borrador.titulo.trim(), options: borrador.opciones.filter((o) => o.trim()).map((text) => ({ text: text.trim() })),
          expires_in_hours: borrador.horas, visibility: borrador.visibility, client_uuid: borrador.client_uuid,
        }, control.signal)
        await descartarBorrador()
        window.dispatchEvent(new CustomEvent('lau-encuesta-creada', { detail: encuesta }))
        return { ok: true, encuesta }
      }
      const hilo = await foro.publicar(comoFormulario(borrador), (n) => (envio.avance = n), control.signal)
      await descartarBorrador()
      insertar(hilo)
      return { ok: true, hilo }
    } catch (error) {
      return { ok: false, error: control?.signal.aborted ? null : error, cancelado: control?.signal.aborted }
    } finally {
      Object.assign(envio, { publicando: false, avance: null })
      control = null
    }
  }

  return { enviar, cancelarEnvio: () => control?.abort(), falta: computed(() => queFalta(borrador)), ...toRefs(envio) }
}
