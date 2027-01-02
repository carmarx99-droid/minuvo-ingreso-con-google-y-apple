/** Donde quien compró ve su compra, cambia la tarjeta o cancela. */
export const MANAGE_URL = 'https://consumer.hotmart.com/purchase';
/** Lo que cuesta Plus, en dólares. El cobro real se define en Hotmart: si cambia allá, se cambia aquí. */
export const PRICES = { month: 7.99, year: 44.99 } as const;
/** El Pase Fundador, de un solo pago, en dólares. */
export const FOUNDER_PRICE = 54.99;
/** Los precios en pesos colombianos, ajustados a lo que se puede pagar allá. Solo los muestra la página; el cobro lo define Hotmart. */
export const PRICES_COP = { month: 24_900, year: 129_000, founder: 159_000 } as const;
/** Días para pedir la devolución del primer pago. Debe ser la misma que se configure en Hotmart (7, 15, 21 o 30). */
export const GUARANTEE_DAYS = 15;
