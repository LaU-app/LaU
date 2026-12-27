/** Texto y destino de cada aviso. Los tipos vienen de LaUapi (Notification y NotificationService). */
export function textoDeAviso(n) {
  const enRespuesta = n.data?.comentario_id
  return {
    follow: 'empezó a seguirte', like: 'le dio «Me gusta» a tu hilo', comment: 'respondió tu hilo', reply_comment: 'respondió tu respuesta', mention: 'te mencionó',
    mesa: `te guardó un lugar en «${n.data?.nombre ?? 'su mesa'}» para estudiar`,
    utilidad: enRespuesta ? 'marcó «Me sirve» en tu respuesta' : 'marcó «Me sirve» en tu hilo',
  }[n.type] ?? n.message ?? 'interactuó con vos'
}
export function destinoDeAviso(n) {
  if (n.type === 'follow') return n.from_user_data?.username ? `/tabs/perfil/${n.from_user_data.username}` : null
  if (n.type === 'mesa') return n.data?.mesa ? `/tabs/study/mesa/${n.data.mesa}` : null
  const post = n.post_id ?? n.data?.post_id
  if (!post) return null
  const respuesta = n.data?.reply_id ?? n.data?.comentario_id
  return respuesta ? `/tabs/post/${post}?respuesta=${respuesta}` : `/tabs/post/${post}`
}
