/** Contratos del chat (Chatify + Laravel). Los nombres de rutas son los que ya existían. */
import api from './api'

export default {
  getContacts: () => api.get('/chat/contacts'),

  /** Página hacia atrás: { data, has_more } en orden cronológico */
  getPage: (userId, { limit = 30, before } = {}) => api.post('/chat/messages', { id: userId, limit, before }).then((r) => r.data),

  /** clientId identifica el mensaje: reintentar con el mismo id nunca lo duplica */
  sendMessage(userId, message, file = null, clientId = null) {
    const datos = new FormData()
    datos.append('id', userId)
    if (message) datos.append('message', message)
    if (file) datos.append('file', file)
    if (clientId) datos.append('client_id', clientId)
    return api.post('/chat/send', datos, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: file ? 120000 : 15000 }).then((r) => r.data)
  },

  typing: (userId) => api.post('/chat/typing', { id: userId }),
  makeSeen: (userId) => api.post('/chat/makeSeen', { id: userId }),
  getFavorites: () => api.get('/chat/favorites'),
  toggleFavorite: (userId) => api.post('/chat/favorite', { id: userId }),
  checkFavorite: (userId) => api.post('/chat/checkFavorite', { id: userId }),
  getSharedPhotos: (userId) => api.post('/chat/shared', { id: userId }),

  async getUnreadCount() {
    return (await api.get('/chat/unread-count')).data
  },
}
