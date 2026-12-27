import { alertController } from '@ionic/vue'
import { AuthService } from '@/services/auth'
import { comoError } from '@/services/foroService'
import { avisar } from './useAvisos'

const MOTIVOS = ['Spam', 'Acoso', 'Contenido inapropiado', 'Suplantación de identidad', 'Otro']

/** Reporte a una persona (POST /reportes). Lo revisa el equipo de LaU. */
export async function reportarPersona(user) {
  const alerta = await alertController.create({
    header: `Reportar a ${user.name}`, message: 'El equipo de LaU lo revisa. Esa persona no sabrá quién reportó.',
    inputs: MOTIVOS.map((m, i) => ({ type: 'radio', label: m, value: m, checked: i === 0 })),
    buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Continuar', handler: (motivo) => { detallar(user, motivo) } }],
  })
  await alerta.present()
}

async function detallar(user, motivo) {
  const obligatorio = motivo === 'Otro'
  const alerta = await alertController.create({
    header: 'Contanos qué pasó', message: obligatorio ? 'Necesitamos una descripción.' : 'La descripción es opcional.',
    inputs: [{ name: 'descripcion', type: 'textarea', attributes: { maxlength: 2000, 'aria-label': 'Descripción' } }],
    buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Enviar reporte', handler: ({ descripcion }) => {
      if (obligatorio && !descripcion?.trim()) return false
      AuthService.reportUser({ reported_user_id: user.id, motivo, descripcion }).then(() => avisar('Reporte enviado. Gracias por avisar.')).catch((e) => avisar(comoError(e, 'No pudimos enviar el reporte.').message, { error: true }))
      return true
    } }],
  })
  await alerta.present()
}
