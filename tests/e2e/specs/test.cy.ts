// Entrada: qué ofrece LaU, acceso inmediato y registro por pasos (API simulada)
describe('Entrada', () => {
  beforeEach(() => {
    cy.viewport(390, 844)
    cy.intercept('**/api/**', { body: { success: true, data: [], count: 0 } })
    cy.intercept('GET', '**/api/universidades', { body: { success: true, data: [{ id: 1, nombre: 'Universidad de El Salvador', dominio: 'ues.edu.sv' }, { id: 2, nombre: 'Universidad Don Bosco', dominio: 'udb.edu.sv' }] } })
    cy.intercept('GET', '**/api/universidades/1/carreras', { body: { success: true, data: [{ id: 10, nombre: 'Ingeniería Civil' }] } })
    cy.intercept('POST', '**/api/auth/check-*', { body: { available: true } })
  })

  it('la bienvenida rotula el ejemplo y ofrece entrar, registrarse o leer', () => {
    cy.visit('/'); cy.location('pathname').should('eq', '/welcome'); cy.contains('h1', 'Tu red universitaria'); cy.contains('figcaption', 'Ejemplo')
    cy.get('img[alt="LaU"]').should('have.attr', 'src', '/LaU.png'); cy.get('.carrusel__riel img').should('have.length', 6).first().should('be.visible').and($i => expect(($i[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0))
    cy.get('.carrusel__puntos button').eq(2).click().should('have.attr', 'aria-current', 'true')
    for (const t of ['Crear cuenta', 'Ya tengo cuenta', 'Leer el foro sin cuenta']) cy.contains('a', t).should('be.visible')
  })
  it('con sesión activa entra directo al foro', () => {
    cy.visit('/welcome', { onBeforeLoad(win) { win.localStorage.setItem('auth_token', 'x'); win.localStorage.setItem('user', '{"id":1,"name":"A","username":"a"}') } }); cy.location('pathname').should('eq', '/tabs/tab1')
  })
  it('registro: valida, reconoce la universidad por el correo y envía lo elegido', () => {
    cy.intercept('POST', '**/api/auth/register', { statusCode: 201, body: { success: true, data: { token: 't', user: { id: 3, name: 'Rosa', username: 'rosa' } } } }).as('registro')
    cy.visit('/register'); cy.get('[role="progressbar"]').should('have.attr', 'aria-valuetext', 'Paso 1 de 4'); cy.contains('button', 'Estudiante').click()
    cy.contains('button', 'Siguiente').click(); cy.get('[role="alert"]').should('contain.text', 'nombre'); cy.focused().should('have.attr', 'data-campo', 'name')
    cy.get('[data-campo="name"]').type('Rosa Díaz'); cy.get('[data-campo="username"]').type('rosa_d'); cy.get('[data-campo="email"]').type('rosa@ues.edu.sv'); cy.contains('button', 'Siguiente').click(); cy.get('#clave-nueva').type('corta'); cy.contains('button', 'Siguiente').click(); cy.get('[role="alert"]').should('contain.text', '8 caracteres')
    cy.get('button[aria-label="Volver"]:visible').click(); cy.get('[data-campo="name"]').should('have.value', 'Rosa Díaz'); cy.contains('button', 'Siguiente').click()
    cy.get('#clave-nueva').clear().type('segura-123'); cy.contains('button', 'Siguiente').click()
    cy.contains('La reconocimos por tu correo').should('be.visible'); cy.get('select').last().select('Ingeniería Civil'); cy.contains('button', 'Crear cuenta').click()
    cy.wait('@registro').its('request.body').should('deep.include', { role: 'estudiante', universidad_id: 1, carrera_id: 10, email: 'rosa@ues.edu.sv' }); cy.location('pathname').should('eq', '/tabs/tab1')
  })
  it('explica credenciales incorrectas y ofrece recuperar con el correo escrito', () => {
    cy.intercept('POST', '**/api/auth/login', { statusCode: 401, body: { message: 'x' } }); cy.visit('/login'); cy.get('input[type="email"]').type('ana@ues.edu.sv'); cy.get('#clave').type('mala{enter}')
    cy.get('[role="alert"]').should('contain.text', 'no coinciden'); cy.contains('a', 'Olvidé mi contraseña').click(); cy.location('pathname').should('eq', '/recuperar'); cy.get('input[type="email"]').should('have.value', 'ana@ues.edu.sv')
  })
})
