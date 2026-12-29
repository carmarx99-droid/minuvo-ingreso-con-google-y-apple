/**
 * Verdadero en la app de App Store y Google Play; falso en la web. Se decide al compilar: lo que no toca ni siquiera viaja.
 * En la tienda no hay Hotmart ni precios de la web, y en la web no hay nada de las tiendas. Lo revisa `scripts/audit.mjs`.
 */
export const STORE: boolean = typeof __STORE__ !== 'undefined' && __STORE__;

/** Lo que se crea una vez en RevenueCat. Las dos claves son públicas, como la de Supabase: solo sirven para comprar. Vacías: la compra todavía no se puede abrir. */
export const SHOP: Readonly<Record<'ios' | 'android' | 'entitlement', string>> = {
  ios: '',
  android: '',
  /** El nombre de lo que se abre al pagar («Entitlement»). */
  entitlement: 'plus',
  /** En las pruebas de pantallas, unas claves de mentira. */
  ...(typeof __SHOP__ !== 'undefined' ? __SHOP__ : {}),
};
/** Dónde se administra o cancela una suscripción, si la tienda no da una dirección propia. */
export const MANAGE = { app_store: 'https://apps.apple.com/account/subscriptions', google_play: 'https://play.google.com/store/account/subscriptions' } as const;
