/** Contratos del foro (ver LaUapi/docs/foro.md). Devuelve datos o lanza un ErrorLaU con mensaje para mostrar. */
import { api } from './api'

export class ErrorLaU extends Error {
  constructor(message, { status = 0, sinConexion = false, errores = null } = {}) {
    super(message)
    this.status = status
    this.sinConexion = sinConexion
    this.errores = errores
  }
}

export function comoError(err, respaldo = 'Algo no salió bien. Probá de nuevo.') {
  if (err instanceof ErrorLaU) return err
  if (!err?.response) return new ErrorLaU('No hay conexión con LaU. Revisá tu internet y probá de nuevo.', { sinConexion: true })
  const { status, data } = err.response
  const errores = data?.errors && typeof data.errors === 'object' ? data.errors : null
  const primero = errores ? [].concat(Object.values(errores)[0])[0] : null
  if (status === 401) return new ErrorLaU('Tu sesión terminó. Volvé a entrar.', { status })
  if (status === 429) return new ErrorLaU('Vas muy rápido. Esperá unos segundos.', { status })
  if (status >= 500) return new ErrorLaU(respaldo, { status })
  return new ErrorLaU(primero || data?.message || respaldo, { status, errores })
}

const pedir = async (promesa, respaldo) => {
  try {
    return (await promesa).data
  } catch (err) {
    throw comoError(err, respaldo)
  }
}

const limpio = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== ''))

export default {
  feed: ({ orden, filtro, materia, cursor } = {}, config) => pedir(api.get('/feed', { params: limpio({ orden, filtro, materia, cursor }), ...config }), 'No pudimos cargar el foro.'),
  novedades: (desde) => pedir(api.get('/feed/novedades', { params: { desde } })).then((d) => d.count),
  contexto: () => pedir(api.get('/foro/contexto')).then((d) => d.data),
  hilo: (id) => pedir(api.get(`/posts/${id}`), 'No pudimos abrir este hilo.').then((d) => d.data),

  /** clase: 'hilo' | 'respuesta'. PUT y DELETE son idempotentes. */
  marcarUtil: (clase, id, valor) => {
    const url = `/${clase === 'hilo' ? 'posts' : 'comments'}/${id}/utilidad`
    return pedir(valor ? api.put(url) : api.delete(url), 'No pudimos guardar tu marca.').then((d) => d.data)
  },
  guardar: (id, valor) => pedir(valor ? api.put(`/posts/${id}/guardado`) : api.delete(`/posts/${id}/guardado`), 'No pudimos guardar el hilo.').then((d) => d.data.guardado),
  guardados: (page = 1) => pedir(api.get('/guardados', { params: { page } })),

  responder: (postId, { comentario, parent_id, client_uuid }) => pedir(api.post(`/posts/${postId}/comments`, { comentario, parent_id, client_uuid }), 'No pudimos enviar tu respuesta.').then((d) => d.data),
  borrarRespuesta: (id) => pedir(api.delete(`/comments/${id}`), 'No pudimos borrar la respuesta.'),
  borrarHilo: (id) => pedir(api.delete(`/posts/${id}`), 'No pudimos borrar el hilo.'),

  publicar: (formData, alAvanzar, signal) =>
    pedir(
      api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
        signal,
        onUploadProgress: (e) => alAvanzar?.(e.total ? Math.round((e.loaded / e.total) * 100) : null),
      }),
      'No pudimos publicar. Tu borrador sigue aquí.',
    ).then((d) => d.data),
  publicarEncuesta: (datos, signal) => pedir(api.post('/polls', datos, { signal }), 'No pudimos publicar la encuesta. Tu borrador sigue aquí.').then((d) => d.data),

  perfil: (usuario) => pedir(api.get(`/perfil/${encodeURIComponent(usuario)}`), 'No pudimos cargar este perfil.').then((d) => d.data),
  hilosDe: (usuario, page = 1) => pedir(api.get(`/perfil/${encodeURIComponent(usuario)}/hilos`, { params: { page } })),
  respuestasDe: (usuario, page = 1) => pedir(api.get(`/perfil/${encodeURIComponent(usuario)}/respuestas`, { params: { page } })),
  editarPerfil: (datos) => pedir(api.patch('/perfil', datos), 'No pudimos guardar los cambios.').then((d) => d.data),
  subirRetrato: (formData, alAvanzar) =>
    pedir(api.post('/perfil/retrato', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000, onUploadProgress: (e) => alAvanzar?.(e.total ? Math.round((e.loaded / e.total) * 100) : null) }), 'No pudimos subir tu foto.').then((d) => d.data),
  /** El rincón: tapa y objetos que flotan alrededor del retrato */
  guardarRincon: (rincon) => pedir(api.put('/perfil/rincon', rincon), 'No pudimos guardar tu rincón.').then((d) => d.data),
  /** { mios, tope, mas_usados: [{ valor, personas }], giphy: ¿hay clave en el servidor? } */
  stickers: () => pedir(api.get('/stickers'), 'No pudimos cargar tus stickers.').then((d) => d.data),
  crearSticker: (blob) => {
    const f = new FormData()
    f.append('imagen', blob, 'sticker.png')
    return pedir(api.post('/stickers', f, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }), 'No pudimos guardar tu sticker.').then((d) => d.data)
  },
  borrarSticker: (clave) => pedir(api.delete(`/stickers/${clave}`), 'No pudimos borrar el sticker.'),
  stickersGiphy: (q, signal) => pedir(api.get('/stickers/giphy', { params: limpio({ q }), signal }), 'GIPHY no respondió.').then((d) => d.data),
  /** Lo que se está hablando ahora, los anuncios de la U y la canción más reciente */
  portada: () => pedir(api.get('/foro/portada')),
  elegirAvatar: (avatar, rasgos) => pedir(api.put('/perfil/retrato/avatar', { avatar, rasgos }), 'No pudimos guardar tu avatar.').then((d) => d.data),
  deshacerRetrato: () => pedir(api.delete('/perfil/retrato/recorte'), 'No pudimos deshacer el recorte.').then((d) => d.data),

  personas: (params, signal) => pedir(api.get('/users', { params: limpio(params), signal }), 'No pudimos buscar personas.').then((d) => d.data),
  recuperar: (email) => pedir(api.post('/auth/recuperar', { email })),
  restablecer: (datos) => pedir(api.post('/auth/restablecer', datos)),
}
