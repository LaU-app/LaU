/**
 * Si dos partes de la pantalla piden lo mismo a la vez, se hace una sola consulta y ambas reciben la respuesta.
 * `gracia` (ms) también cubre dos pedidos seguidos al abrir una vista.
 */
const enCurso = new Map<string, Promise<unknown>>()

export function compartirPeticion<T>(clave: string, pedir: () => Promise<T>, gracia = 0): Promise<T> {
    const activa = enCurso.get(clave) as Promise<T> | undefined
    if (activa) return activa
    const nueva = pedir()
    const soltar = () => { if (enCurso.get(clave) === nueva) enCurso.delete(clave) }
    nueva.then(() => (gracia ? setTimeout(soltar, gracia) : soltar()), soltar)
    enCurso.set(clave, nueva)
    return nueva
}
