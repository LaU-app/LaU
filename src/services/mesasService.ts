import { api } from './api'
import { comoError } from './foroService'
import { anotarHora } from '@/utils/mesa/horaServidor'
import type { DatosAbrir, FotoMesa, Persona, ResumenMesa } from '@/types/mesa'

/** Cada respuesta trae la hora del servidor: de paso se afina el reloj */
async function pedir<T>(hacer: () => Promise<any>, respaldo: string): Promise<T> {
  const salio = Date.now()
  try {
    const { data } = await hacer()
    anotarHora(data.server_now, salio, Date.now())
    return data.data
  } catch (e) {
    throw comoError(e, respaldo)
  }
}
const en = (codigo: string, accion: string) => `/mesas/${encodeURIComponent(codigo)}/${accion}`
const hacer = (codigo: string, accion: string, datos = {}, respaldo = 'No pudimos avisarle a la mesa. Probá de nuevo.') => pedir<FotoMesa>(() => api.post(en(codigo, accion), datos), respaldo)

export const mesasService = {
  todas: () => pedir<{ mia: FotoMesa | null; amigos: ResumenMesa[] }>(() => api.get('/mesas'), 'No pudimos ver las mesas de tus amigos.'),
  ver: (codigo: string) => pedir<FotoMesa>(() => api.get(`/mesas/${encodeURIComponent(codigo)}`), 'No pudimos abrir la mesa.'),
  abrir: (datos: DatosAbrir) => pedir<FotoMesa>(() => api.post('/mesas', datos), 'No pudimos abrir la mesa.'),
  ajustar: (codigo: string, datos: Partial<DatosAbrir>) => pedir<FotoMesa>(() => api.patch(`/mesas/${encodeURIComponent(codigo)}`, datos), 'No pudimos guardar el cambio.'),
  sentarse: (codigo: string, tema: string | null) => hacer(codigo, 'sentarse', { tema }, 'No pudimos darte lugar en la mesa.'),
  levantarse: (codigo: string) => hacer(codigo, 'levantarse'),
  arrancar: (codigo: string) => hacer(codigo, 'arrancar'),
  detener: (codigo: string) => hacer(codigo, 'detener'),
  pausa: (codigo: string, pausa: boolean) => hacer(codigo, 'pausa', { pausa }),
  latido: (codigo: string) => hacer(codigo, 'latido'),
  gesto: (codigo: string, tipo: string, para: number | null) => hacer(codigo, 'gesto', { tipo, para }),
  amigos: (codigo: string, q = '') => pedir<Persona[]>(() => api.get(en(codigo, 'amigos'), { params: q ? { q } : {} }), 'No pudimos cargar a tus amigos.'),
  invitar: (codigo: string, personas: number[]) => pedir<{ invitados: number[] }>(() => api.post(en(codigo, 'invitar'), { personas }), 'No pudimos enviar las invitaciones.'),
}
