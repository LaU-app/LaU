/// <reference types="cypress" />
// Descubrir: personas y publicaciones, con la API simulada.
const me = { id: 7, name: 'Mateo Canales', username: 'mateo', imagen_url: null, universidad_id: 1 }
const persona = (id: number, name: string, extra = {}) => ({ id, name, username: name.toLowerCase().split(' ')[0], imagen_url: null, is_following: false, followers_count: 0, carrera: { nombre: 'Arquitectura' }, universidad: { nombre: 'Universidad de El Salvador', siglas: 'UES' }, ...extra })
const personas = [persona(21, 'Ana López'), persona(22, 'Carlos Pérez'), persona(23, 'Sofía Martínez')]
const post = (id: number, titulo: string) => ({ id, tipo: 'texto', titulo, texto: 'Texto', user: personas[0], user_id: 21, created_at: new Date().toISOString(), utilidades_count: 0, comentarios_count: 0, likes_count: 0, visibility: 'public' })
const pagina = (data: unknown[], page = 1, last = 1) => ({ success: true, data: { data, current_page: page, last_page: last, total: data.length } })

function open(path = '/tabs/users') {
  cy.intercept('**/api/**', { body: { success: true, data: [], count: 0 } })
  cy.intercept('GET', '**/api/auth/user', { body: { success: true, data: me } })
  cy.intercept('GET', '**/api/foro/contexto', { body: { success: true, data: { materias: [{ nombre: 'Cálculo I', hilos: 4 }], sin_respuesta: [], recursos: [] } } })
  cy.intercept('GET', '**/api/users?*', (req) => {
    const q = String(req.query.search ?? '').toLowerCase()
    if (q === 'lenta') return req.reply({ delay: 1500, body: pagina([personas[1]]) })
    if (q === 'cae') return req.reply({ statusCode: 500, body: { message: 'x' } })
    req.reply(pagina(personas.filter(p => p.name.toLowerCase().includes(q))))
  }).as('personas')
  cy.intercept('GET', '**/api/posts/search*', (req) => req.reply(req.query.page === '2' ? pagina([post(2, 'Segunda página'), post(1, 'Guía de cálculo')], 2, 2) : pagina([post(1, 'Guía de cálculo')], 1, 2))).as('posts')
  cy.visit(path, { onBeforeLoad(win) { win.localStorage.setItem('auth_token', 'e2e'); win.localStorage.setItem('user', JSON.stringify(me)); win.localStorage.setItem('has_asked_notifications', 'true') } })
}
const campo = () => cy.get('.buscador input[type="search"]')

describe('Descubrir', () => {
  beforeEach(() => cy.viewport(390, 844))

  it('primera visita, búsqueda con espera y resultados con nombre, contexto y acción', () => {
    open(); cy.contains('h2', 'De tu campus').should('be.visible'); cy.get('.personas li').should('have.length', 3)
    campo().type('sofía'); cy.get('.personas li').should('have.length', 1).and('contain.text', 'Sofía Martínez').and('contain.text', 'Arquitectura · UES')
    cy.get('.personas li button').should('have.attr', 'aria-label', 'Seguir a Sofía Martínez')
    cy.location('search').should('include', 'q=sof')
    cy.get('@personas.all').should('have.length.at.most', 3)
  })

  it('una respuesta vieja que llega tarde no pisa la nueva', () => {
    open(); campo().type('lenta'); cy.wait(400); campo().clear().type('ana'); cy.get('.personas li').should('have.length', 1).and('contain.text', 'Ana López'); cy.wait(1500); cy.get('.personas li').should('contain.text', 'Ana López')
  })

  it('sin resultados y conexión caída con reintento', () => {
    open(); campo().type('zzz'); cy.contains('Nada con «zzz»').should('be.visible')
    campo().clear().type('cae'); cy.contains('No pudimos buscar').should('be.visible')
    cy.intercept('GET', '**/api/users?*', { body: pagina([personas[0]]) }); cy.contains('button', 'Reintentar').click(); cy.get('.personas li').should('have.length', 1)
  })

  it('publicaciones: página siguiente sin repetir, y al volver conserva búsqueda y resultados', () => {
    cy.intercept('GET', '**/api/posts/1', { body: { success: true, data: { ...post(1, 'Guía de cálculo'), comentarios: [] } } })
    open(); cy.contains('[role="tab"]', 'Publicaciones').click(); cy.contains('.lau-chip', 'Cálculo I').click()
    cy.get('[data-hilo="1"]').should('be.visible'); cy.contains('button', 'Ver más').click({ force: true }); cy.get('[data-hilo]').should('have.length', 2)
    cy.intercept('GET', '**/api/posts/1', { body: { success: true, data: { ...post(1, 'Guía de cálculo'), comentarios: [] } } })
    cy.get('[data-hilo="1"] .hilo__cuerpo').click(); cy.location('pathname').should('eq', '/tabs/post/1'); cy.go('back')
    campo().should('have.value', 'Cálculo I'); cy.get('[data-hilo]').should('have.length', 2)
  })

  it('un enlace con la búsqueda la abre tal cual', () => {
    open('/tabs/users?ver=publicaciones&q=integrales'); campo().should('have.value', 'integrales'); cy.wait('@posts').its('request.query').should('include', { q: 'integrales' })
    cy.contains('[role="tab"]', 'Publicaciones').should('have.attr', 'aria-selected', 'true')
  })
})
