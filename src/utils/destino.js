/** Solo se vuelve a pantallas de la propia app: ?siguiente= no puede llevar a otro sitio. */
export const destinoSeguro = (valor) => (typeof valor === 'string' && /^\/(tabs|asistente)(\/|\?|$)/.test(valor) && !valor.includes('\\') ? valor : '/tabs/tab1')
