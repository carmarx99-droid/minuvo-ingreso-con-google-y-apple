import { PACKAGE_TYPE, Purchases, PURCHASES_ERROR_CODE, type CustomerInfo, type PurchasesPackage } from '@revenuecat/purchases-capacitor';
import { MANAGE, SHOP } from '../config/store.ts';
import type { Plan } from '../domain/index.ts';
import { isIos } from '../pwa.ts';

// Las compras de App Store y Google Play. RevenueCat recibe un número interno, nunca el correo, el nombre ni un identificador de anuncios.

export type Period = 'year' | 'month';
export interface Offer {
  period: Period;
  /** Tal como lo da la tienda, en la moneda de la persona. */
  price: string;
  /** Cuánto sale al mes. */
  monthly: string | null;
  amount: number;
}
const KEY = isIos() ? SHOP.ios : SHOP.android;
export const source = isIos() ? 'app_store' : 'google_play';

/** Lo que la tienda sabe de esta persona, escrito como cualquier otro plan de la app. */
export function planOf(info: Pick<CustomerInfo, 'entitlements'>): Plan | null {
  const it = info.entitlements.all[SHOP.entitlement];
  if (!it || it.store === 'PROMOTIONAL') return null;
  const until = it.expirationDate === null ? null : new Date(it.expirationDate).toISOString();
  const state = it.billingIssueDetectedAt ? 'past_due' : it.willRenew ? 'active' : 'canceled';
  return { source: it.store === 'PLAY_STORE' ? 'google_play' : 'app_store', kind: until === null ? 'one_time' : 'subscription', state: it.isActive ? state : 'canceled', valid_until: until, renews_at: it.isActive && state === 'active' ? until : null };
}

let ready: Promise<void> | null = null;
let heard: (plan: Plan | null) => void = () => undefined;
/** Falso si las tiendas todavía no están configuradas. `user`: el número interno de su cuenta, si entró. */
export async function open(user: string | null, onPlan: (plan: Plan | null) => void): Promise<boolean> {
  heard = onPlan;
  if (!KEY) return false;
  ready ??= (async () => {
    await Purchases.configure({ apiKey: KEY, appUserID: user, automaticDeviceIdentifierCollectionEnabled: false, diagnosticsEnabled: false });
    await Purchases.addCustomerInfoUpdateListener((info) => heard(planOf(info)));
  })().catch((e: unknown) => { ready = null; throw e; });
  await ready;
  heard(planOf((await Purchases.getCustomerInfo()).customerInfo));
  return true;
}
/** Entró a su cuenta: lo comprado aquí pasa a ser de ella. */
export async function belong(user: string): Promise<void> {
  if (!KEY || !ready) return;
  await ready;
  heard(planOf((await Purchases.logIn({ appUserID: user })).customerInfo));
}
/** Borró su cuenta o todo lo del teléfono. La suscripción sigue en la tienda y se puede restaurar. */
export async function part(): Promise<void> {
  if (!KEY || !ready) return;
  await ready;
  if (!(await Purchases.isAnonymous()).isAnonymous) await Purchases.logOut();
}

const packs = new Map<Period, PurchasesPackage>();
/** Los planes con su precio de hoy. Vacío: la tienda no los dio. */
export async function offers(): Promise<Offer[]> {
  const { current } = await Purchases.getOfferings();
  for (const pack of current?.availablePackages ?? []) {
    if (pack.packageType === PACKAGE_TYPE.ANNUAL) packs.set('year', pack);
    if (pack.packageType === PACKAGE_TYPE.MONTHLY) packs.set('month', pack);
  }
  return (['year', 'month'] as const).flatMap((period) => {
    const product = packs.get(period)?.product;
    return product ? [{ period, price: product.priceString, amount: product.price, monthly: period === 'year' ? product.pricePerMonthString : null }] : [];
  });
}
const codeOf = (e: unknown) => (e as { code?: unknown }).code;
/** pending: falta que alguien lo apruebe, o el pago tarda. */
export async function buy(period: Period): Promise<'done' | 'canceled' | 'pending'> {
  const pack = packs.get(period);
  if (!pack) throw new Error('Sin planes');
  try {
    const { customerInfo } = await Purchases.purchasePackage({ aPackage: pack });
    heard(planOf(customerInfo));
    return customerInfo.entitlements.active[SHOP.entitlement] ? 'done' : 'pending';
  } catch (e) {
    if (codeOf(e) === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR || (e as { userCancelled?: unknown }).userCancelled === true) return 'canceled';
    if (codeOf(e) === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return 'pending';
    throw e;
  }
}
/** Verdadero si encontró una compra vigente. */
export async function restore(): Promise<boolean> {
  const { customerInfo } = await Purchases.restorePurchases();
  heard(planOf(customerInfo));
  return customerInfo.entitlements.active[SHOP.entitlement] !== undefined;
}
/** La página de la tienda para cancelar o cambiar de plan. */
export const manageUrl = async (): Promise<string> => (await Purchases.getCustomerInfo()).customerInfo.managementURL ?? MANAGE[source];
