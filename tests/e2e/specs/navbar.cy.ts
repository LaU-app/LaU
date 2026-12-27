// Navegación principal: barra inferior en móvil, compacta en tablet y lateral en escritorio.
// La opción activa sale siempre de la ruta. La API se simula.
const user = { id: 1, name: 'Mateo Prueba', username: 'mateo', email: 'mateo@lau.test', imagen_url: null }
const emptyPage = { success: true, data: { data: [], current_page: 1, last_page: 1, total: 0 }, count: 0 }

function stubApi() {
  cy.intercept('**/api/**', { statusCode: 200, body: emptyPage })
  cy.intercept('GET', '**/api/auth/user', { body: { success: true, data: user } })
  cy.intercept('GET', '**/api/feed?*', { body: { success: true, data: [], meta: { estrategia: 'recientes', razon: 'sin_historial', siguiente: null, marca: null } } })
  cy.intercept('GET', '**/api/feed/novedades*', { body: { success: true, count: 0 } })
  cy.intercept('GET', '**/api/foro/contexto', { body: { success: true, data: { materias: [], sin_respuesta: [], recursos: [] } } })
  cy.intercept('GET', '**/api/perfil/*', { body: { success: true, data: { ...user, bio: null, intereses: [], piezas: [], retrato: null, es_propio: true, destacados: [], conteos: { hilos: 0, respuestas: 0, seguidores: 0, siguiendo: 0, sirvio: 0 } } } })
  cy.intercept('GET', '**/api/perfil/*/hilos*', { body: { success: true, data: [], meta: { siguiente: null } } })
  cy.intercept('GET', '**/api/chat/unread-count', { body: { success: true, count: 3 } })
  cy.intercept('GET', '**/api/banners/active', { body: { success: true, data: null } })
  cy.intercept('POST', '**/api/realtime/auth', { statusCode: 403, body: { message: 'e2e' } })
  cy.intercept('GET', '**/api/chat/contacts', { body: [] })
  cy.intercept('GET', '**/api/chat/favorites', { body: [] })
  cy.intercept('GET', '**/api/marketplace/campus-map', { body: { success: true, data: { campuses: [], ferias: [], my_campus_id: null } } })
  const weekly = Array.from({ length: 7 }, (_, i) => ({ date: `2026-10-${String(10 + i).padStart(2, '0')}`, seconds: 0 }))
  cy.intercept('GET', '**/api/pomodoro/stats', { body: { success: true, data: { timezone: 'America/El_Salvador', today_seconds: 0, week_seconds: 0, month_seconds: 0, sessions_completed: 0, pomodoros_completed: 0, current_streak: 0, best_streak: 0, daily_average_seconds: 0, streak_minimum_seconds: 1500, weekly } } }).as('stats')
  cy.intercept('GET', '**/api/pomodoro/leaderboard*', { body: { success: true, data: { entries: [], me: null, ranking_public: false, available_scopes: ['global'], timezone: 'America/El_Salvador' } } })
  cy.intercept('GET', '**/api/pomodoro/preferences', { body: { success: true, data: { focus_minutes: 25, short_break_minutes: 5, long_break_minutes: 15, cycles_before_long_break: 4, ranking_public: false } } })
  cy.intercept('GET', '**/api/pomodoro/active', { body: { success: true, data: null } })
}
function open(path: string, tema = 'claro') {
  stubApi()
  cy.visit(path, { onBeforeLoad(win) {
    win.localStorage.setItem('auth_token', 'e2e-token')
    win.localStorage.setItem('user', JSON.stringify(user))
    win.localStorage.setItem('has_asked_notifications', 'true')
    win.localStorage.setItem('lau_tema', tema)
  } })
}
const tap = (texto: string) => cy.get('nav[aria-label="Navegación principal"], nav[aria-label="Tu campus"]').contains('button:visible', texto).click()
const activa = (texto: string | null) => (texto ? cy.get('button[aria-current="page"]:visible').should('have.length', 1).and('contain.text', texto) : cy.get('button[aria-current="page"]:visible').should('not.exist'))
const ruta = (path: string, search = '') => { cy.location('pathname').should('eq', path); if (search) cy.location('search').should('eq', search) }

describe('Barra inferior (móvil)', () => {
  beforeEach(() => cy.viewport(390, 844))

  it('cada opción navega con un toque, muestra texto y deja una sola activa', () => {
    open('/tabs/tab1')
    activa('Inicio')
    cy.contains('nav button', 'Mensajes').should('contain.text', '3').and('contain.text', 'sin leer')
    for (const [texto, path] of [['Descubrir', '/tabs/users'], ['Mensajes', '/tabs/chat'], ['Perfil', '/tabs/perfil/me'], ['Inicio', '/tabs/tab1']]) { tap(texto); ruta(path); activa(texto) }
    cy.get('ion-tab-bar button').each($b => { const r = $b[0].getBoundingClientRect(); expect(r.width, 'ancho táctil').to.be.at.least(44); expect(r.height, 'alto táctil').to.be.at.least(44) })
  })

  it('Estudio y Marketplace cambian las opciones y siempre dejan volver a Inicio', () => {
    open('/tabs/study')
    for (const [texto, path, search] of [['Ranking', '/tabs/study', '?tab=ranking'], ['Enfoque', '/tabs/study', '?tab=focus'], ['Progreso', '/tabs/study', '?tab=progress'], ['Tareas', '/tabs/tasks', '']]) { tap(texto); ruta(path, search); activa(texto) }
    tap('Inicio'); ruta('/tabs/tab1')
    cy.get('button[aria-label^="Marketplace"]:visible').click(); ruta('/tabs/marketplace')
    for (const [texto, path] of [['Carrito', '/tabs/marketplace/cart'], ['Apartados', '/tabs/marketplace/orders'], ['Mi tienda', '/tabs/marketplace/dashboard'], ['Inicio', '/tabs/tab1']]) { tap(texto); ruta(path); activa(texto) }
  })

  it('toques seguidos terminan en el último', () => {
    open('/tabs/tab1'); tap('Descubrir'); tap('Mensajes'); tap('Perfil'); tap('Inicio'); ruta('/tabs/tab1'); activa('Inicio')
    cy.get('ion-tabs ion-router-outlet > .ion-page:not(.ion-page-hidden):not(.ion-page-invisible)').should('have.length', 1)
  })

  it('si se toca otra opción mientras una abre, gana la última', () => {
    open('/tabs/tab1'); activa('Inicio')
    cy.get('nav[aria-label="Navegación principal"]').then($n => { const b = (t: string) => [...$n[0].querySelectorAll('button')].find(x => x.textContent!.includes(t))!; b('Perfil').click(); b('Mensajes').click(); b('Inicio').click() })
    cy.wait(600); ruta('/tabs/tab1'); activa('Inicio')
    cy.get('nav[aria-label="Navegación principal"]').then($n => { const b = (t: string) => [...$n[0].querySelectorAll('button')].find(x => x.textContent!.includes(t))!; b('Perfil').click(); b('Descubrir').click() })
    ruta('/tabs/users'); activa('Descubrir')
  })

  it('en un hilo la barra se oculta y no se puede enfocar', () => {
    open('/tabs/post/12')
    cy.get('ion-tab-bar.lau-barra').should('have.class', 'esta-oculta').and('not.be.visible')
    cy.get('ion-tab-bar.lau-barra nav').should('have.attr', 'inert')
  })
})

describe('Rutas y otros tamaños', () => {
  it('los enlaces anteriores siguen funcionando', () => {
    cy.viewport(390, 844)
    for (const [vieja, nueva, search] of [['/users', '/tabs/users', ''], ['/settings', '/tabs/ajustes', ''], ['/notification-settings', '/tabs/ajustes', ''], ['/chat/9?product=4', '/tabs/chat/9', '?product=4'], ['/create-post/musica', '/tabs/tab1', '?crear=musica'], ['/tabs/create-post/archivo', '/tabs/tab1', '?crear=archivo'], ['/create-poll', '/tabs/tab1', '?crear=encuesta'], ['/marketplace/cart', '/tabs/marketplace/cart', ''], ['/study?tab=progress', '/tabs/study', '?tab=progress']]) { open(vieja); ruta(nueva, search); if (vieja.startsWith('/study')) cy.wait('@stats') }
  })

  it('un "%" en el perfil no rompe la navegación', () => { cy.viewport(390, 844); open('/tabs/perfil/100%25'); activa(null) })

  it('sin sesión, una pantalla privada lleva a entrar y recuerda el destino', () => {
    stubApi(); cy.visit('/tabs/ajustes'); ruta('/login', '?siguiente=/tabs/ajustes')
  })

  for (const [ancho, clase] of [[768, 84], [1024, 84], [1440, 220]]) {
    it(`a ${ancho} px la navegación es lateral de ${clase} px y no hay barra inferior`, () => {
      cy.viewport(ancho, 900); open('/tabs/tab1')
      cy.get('aside.lateral').should($a => expect(Math.round($a[0].getBoundingClientRect().width)).to.eq(clase))
      cy.get('ion-tab-bar').should('not.exist')
      tap('Mensajes'); ruta('/tabs/chat'); activa('Mensajes')
    })
  }

  it('el contexto solo aparece cuando cabe', () => {
    cy.viewport(1440, 900); open('/tabs/tab1'); cy.get('aside.contexto').should('exist')
    cy.viewport(1200, 900); cy.get('aside.contexto').should('not.exist')
  })
})

describe('Apariencia', () => {
  it('se elige solo en Ajustes, persiste y se aplica antes del primer pintado', () => {
    cy.viewport(390, 844); open('/tabs/ajustes')
    cy.get('html').should('not.have.class', 'ion-palette-dark')
    cy.get('[role="radio"][data-tema="oscuro"]').click().should('have.attr', 'aria-checked', 'true')
    cy.get('html').should('have.class', 'ion-palette-dark')
    cy.get('[role="radio"][data-tema="oscuro"]').focus().type('{leftarrow}')
    cy.get('[role="radio"][data-tema="claro"]').should('have.attr', 'aria-checked', 'true').and('have.focus')
    cy.get('[role="radio"][data-tema="oscuro"]').click()
    let alMontar = false
    stubApi()
    cy.visit('/tabs/ajustes', { onBeforeLoad(win) { win.addEventListener('DOMContentLoaded', () => { alMontar = win.document.documentElement.classList.contains('ion-palette-dark') }, { capture: true }) } })
    cy.get('html').should('have.class', 'ion-palette-dark').then(() => expect(alMontar, 'oscuro antes de montar la app').to.eq(true))
  })
})
