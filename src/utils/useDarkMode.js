/** Compatibilidad: las superficies anteriores solo leen si el tema es oscuro. La elección vive en useTema. */
import { iniciarTema, useTema } from './useTema'

export function useDarkMode() {
  const { esOscuro } = useTema()
  return { isDarkMode: esOscuro, initDarkMode: iniciarTema }
}
