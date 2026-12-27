/// <reference types="cypress" />
// Recorrido completo contra la API local con los fixtures del foro:
//   php artisan db:seed --class=ForoFixturesSeeder
// Si la API no está activa, la suite se omite (no simula un resultado).
const API = Cypress.env('API') || 'http://localhost:8000/api'
const cuentas: Record<string, string> = { fatima_portillo: 'fatima.portillo@ues.edu.sv', lucia_menjivar: 'lucia.menjivar@ues.edu.sv', tercera_prueba: 'tercera.prueba@example.com' }
let sesiones: Record<string, any> = {}

const abrir = (path: string, cuenta?: string) => cy.visit(path, { onBeforeLoad(win) {
  win.localStorage.setItem('has_asked_notifications', 'true')
  if (!cuenta) return
  win.localStorage.setItem('auth_token', sesiones[cuenta].token); win.localStorage.setItem('user', JSON.stringify(sesiones[cuenta].user)); win.localStorage.setItem('remember_me', 'true')
} })

describe('Entre clases', () => {
  before(function () {
    cy.request({ url: `${API}/test`, failOnStatusCode: false, retryOnNetworkFailure: false, timeout: 4000 }).then((r) => { if (r.status !== 200) this.skip() })
    for (const [usuario, email] of Object.entries(cuentas)) cy.request('POST', `${API}/auth/login`, { email, password: 'campus2026' }).then((r) => { sesiones[usuario] = r.body.data })
  })

  for (const [ancho, alto] of [[390, 844], [1440, 900]]) {
    it(`Inicio → hilo → «Me sirve» → perfil → mensaje → volver (${ancho} px)`, () => {
      cy.viewport(ancho, alto); abrir('/tabs/tab1', 'fatima_portillo')
      cy.contains('.vistas button', 'Recientes').click()
      cy.contains('[data-hilo]', '¿Cómo plantearon el ejercicio 4 de Cálculo I?').find('.hilo__cuerpo').click()
      cy.location('pathname').should('match', /\/tabs\/post\/\d+/)
      cy.contains('[data-respuesta]', 'Casi siempre es el orden de los límites').find('.util').first().as('util').then(($b) => {
        const marcada = $b.attr('aria-pressed') === 'true', n = Number($b.find('.util__total .solo-lector').text())
        cy.get('@util').click().should('have.attr', 'aria-pressed', String(!marcada)); cy.get('@util').find('.util__total .solo-lector').should('have.text', String(n + (marcada ? -1 : 1)))
        cy.reload(); cy.contains('[data-respuesta]', 'Casi siempre es el orden').find('.util').first().should('have.attr', 'aria-pressed', String(!marcada)).click().should('have.attr', 'aria-pressed', String(marcada))
      })
      cy.contains('.respuesta__autor a', 'Diego Alvarenga').first().click(); cy.get('.rincon h1').should('contain.text', 'Diego Alvarenga')
      cy.contains('.perfil__acciones a', 'Mensaje').click(); cy.location('pathname').should('match', /\/tabs\/chat\/\d+/)
      const texto = `Gracias por la explicación ${ancho}-${Date.now()}`
      cy.get('.charla__escribir textarea').type(texto); cy.get('.charla__enviar').click(); cy.contains('.mensaje', texto).should('have.length', 1).and('contain.text', 'Enviado')
      cy.go('back'); cy.location('pathname').should('eq', '/tabs/perfil/diego_alvarenga'); cy.get('.rincon').should('exist'); cy.go('back'); cy.location('pathname').should('match', /\/tabs\/post\//)
    })
  }

  it('publica una vez aunque se toque dos veces, y el borrador sobrevive a un corte', () => {
    cy.viewport(1440, 900); abrir('/tabs/tab1', 'fatima_portillo'); const titulo = `¿Cómo citan en APA? ${Date.now()}`
    cy.get('[data-caja-crear] textarea').type('Necesito citar un video'); cy.contains('.crear__enviar button', 'Más opciones').click()
    cy.get('.editor__titulo').type(titulo); cy.intercept('POST', '**/api/posts', { forceNetworkError: true }).as('corte')
    cy.contains('.editor__cabeza button', 'Publicar').click(); cy.get('#editor-error').should('contain.text', 'conexión'); cy.wait(500); cy.reload()
    cy.get('.editor__titulo').should('have.value', titulo); cy.intercept('POST', '**/api/posts', (req) => req.continue()).as('publicar')
    cy.contains('.editor__cabeza button', 'Publicar').dblclick(); cy.get('.editor').should('not.exist'); cy.get(`[data-hilo]:contains("${titulo}")`).should('have.length', 1)
    cy.request({ url: `${API}/perfil/fatima_portillo/hilos`, headers: { Authorization: `Bearer ${sesiones.fatima_portillo.token}` } }).its('body.data').then((l: any[]) => {
      const mios = l.filter((p) => p.titulo === titulo)
      expect(mios).to.have.length(1)
      cy.request({ method: 'DELETE', url: `${API}/posts/${mios[0].id}`, headers: { Authorization: `Bearer ${sesiones.fatima_portillo.token}` } }) // no deja rastro en la base de desarrollo
    })
  })

  it('una tercera cuenta no lee el hilo ajeno ni lo publicado para seguidores', () => {
    const cabeza = { Authorization: `Bearer ${sesiones.tercera_prueba.token}` }
    cy.request({ method: 'POST', url: `${API}/chat/messages`, headers: cabeza, body: { id: sesiones.lucia_menjivar.user.id, limit: 50 } }).its('body.data').should('have.length', 0)
    cy.viewport(390, 844); abrir('/tabs/tab1', 'tercera_prueba'); cy.get('[data-hilo]').should('exist'); cy.contains('Solo para quienes me siguen').should('not.exist')
  })

  it('una sesión vencida lleva a entrar y vuelve a la misma pantalla', () => {
    cy.viewport(390, 844); sesiones.vencida = { token: '1|vencido', user: sesiones.lucia_menjivar.user }; abrir('/tabs/ajustes', 'vencida')
    cy.location('pathname', { timeout: 8000 }).should('eq', '/login'); cy.location('search').should('include', 'siguiente=/tabs/ajustes')
    cy.get('input[type="email"]').type(cuentas.lucia_menjivar); cy.get('#clave').type('campus2026{enter}'); cy.location('pathname').should('eq', '/tabs/ajustes')
  })
})
