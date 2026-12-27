/** Donde quien compró ve su compra, cambia la tarjeta o cancela. */
export const MANAGE_URL = 'https://consumer.hotmart.com/purchase';
/** Lo que cuesta Plus, en dólares. El cobro real se define en Hotmart: si cambia allá, se cambia aquí. */
export const PRICES = { month: 6.99, year: 39 } as const;
/** Días para pedir la devolución del primer pago. Debe ser la misma que se configure en Hotmart (7, 15, 21 o 30). */
export const GUARANTEE_DAYS = 15;
