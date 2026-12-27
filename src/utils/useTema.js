/**
 * Tema de LaU: 'sistema' | 'claro' | 'oscuro'. Se elige solo en Ajustes → Apariencia.
 * index.html aplica la clase antes del primer pintado con la misma clave, así que no hay destello.
 */
import { computed, ref } from 'vue'
import { ajustarBarra } from './barraEstado'

export const CLAVE_TEMA = 'lau_tema'
export const TEMAS = ['sistema', 'claro', 'oscuro']

const sistemaOscuro = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null

/** Lee la preferencia; si solo existe la clave anterior (darkMode), la respeta. */
export function leerTema(storage = localStorage) {
  const guardado = storage.getItem(CLAVE_TEMA)
  if (TEMAS.includes(guardado)) return guardado
  const anterior = storage.getItem('darkMode')
  return anterior === 'true' ? 'oscuro' : anterior === 'false' ? 'claro' : 'sistema'
}

const tema = ref('sistema')
const prefiereOscuro = ref(Boolean(sistemaOscuro?.matches))
const esOscuro = computed(() => tema.value === 'oscuro' || (tema.value === 'sistema' && prefiereOscuro.value))
let iniciado = false

function aplicar() {
  const raiz = document.documentElement
  raiz.classList.toggle('ion-palette-dark', esOscuro.value)
  raiz.classList.toggle('dark', esOscuro.value) // variante dark: de Tailwind
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', esOscuro.value ? '#12161f' : '#f3f4f6')
  ajustarBarra(60)
}

export function iniciarTema() {
  if (iniciado) return
  iniciado = true
  tema.value = leerTema()
  sistemaOscuro?.addEventListener?.('change', (e) => {
    prefiereOscuro.value = e.matches
    aplicar()
  })
  // Otra pestaña cambió el tema
  window.addEventListener('storage', (e) => {
    if (e.key !== CLAVE_TEMA) return
    tema.value = leerTema()
    aplicar()
  })
  aplicar()
}

export function elegirTema(nuevo) {
  if (!TEMAS.includes(nuevo)) return
  tema.value = nuevo
  localStorage.setItem(CLAVE_TEMA, nuevo)
  localStorage.removeItem('darkMode')
  aplicar()
}

export function useTema() {
  iniciarTema()
  return { tema, esOscuro, elegirTema }
}
