import { v4 } from 'uuid';

/** Avisos como los manda Hotmart en la versión 2.0.0, con datos inventados. `day` son días desde el 1 de enero de 2026. */
export const DAY = 86_400_000;
export const ms = (day: number) => Date.UTC(2026, 0, 1, 12) + day * DAY;
export const PRODUCT = 1000001;

interface Options {
  day: number;
  email?: string;
  tx?: string;
  offer?: string;
  product?: number;
  /** Código del suscriptor. Con él, es una suscripción. */
  sub?: string;
  /** Día del próximo cobro. */
  next?: number;
  status?: string;
  id?: string;
}
export function purchase(event: string, { day, email = 'compra@ejemplo.test', tx = 'HP0000000001', offer = 'unico01', product = PRODUCT, sub, next, status = 'APPROVED', id = v4() }: Options) {
  return {
    id, creation_date: ms(day), event, version: '2.0.0',
    data: {
      product: { id: product, ucode: v4(), name: 'Producto', has_co_production: false },
      affiliates: [{ affiliate_code: '', name: '' }],
      buyer: {
        email, name: 'Nombre Privado', first_name: 'Nombre', last_name: 'Privado', checkout_phone: '3001234567',
        document: '1122334455', document_type: 'DOCUMENT', address: { country: 'Colombia', country_iso: 'CO', city: 'Ciudad', address: 'Calle Privada 1' },
      },
      producer: { name: 'Quien Vende', document: '9988776655' },
      commissions: [{ value: 10, currency_value: 'USD', source: 'PRODUCER' }],
      purchase: {
        transaction: tx, status, order_date: ms(day), approved_date: ms(day), price: { value: 10, currency_value: 'USD' }, full_price: { value: 10, currency_value: 'USD' },
        offer: { code: offer }, payment: { type: 'CREDIT_CARD', installments_number: 1 }, checkout_country: { name: 'Colombia', iso: 'CO' },
        ...(next === undefined ? {} : { date_next_charge: ms(next) }), ...(sub ? { recurrence_number: 1 } : {}),
      },
      ...(sub ? { subscription: { status: 'ACTIVE', plan: { id: 1, name: 'Mensual' }, subscriber: { code: sub } } } : {}),
    },
  };
}
const envelope = (event: string, day: number, data: object, id = v4()) => ({ id, creation_date: ms(day), event, version: '2.0.0', data });
export const cancellation = ({ day, sub, next, email = 'compra@ejemplo.test', product = PRODUCT }: { day: number; sub: string; next: number; email?: string; product?: number }) =>
  envelope('SUBSCRIPTION_CANCELLATION', day, {
    date_next_charge: ms(next), cancellation_date: ms(day), actual_recurrence_value: 5, product: { id: product, name: 'Producto' },
    subscriber: { code: sub, name: 'Nombre Privado', email, phone: { dddCell: '', cell: '3001234567' } }, subscription: { id: 1, plan: { id: 1, name: 'Mensual' } },
  });
export const switchPlan = ({ day, sub, next }: { day: number; sub: string; next: number }) =>
  envelope('SWITCH_PLAN', day, {
    switch_plan_date: ms(day), subscription: { subscriber_code: sub, status: 'ACTIVE', date_next_charge: ms(next), product: { id: PRODUCT, name: 'Producto' }, user: { email: 'compra@ejemplo.test' } },
    plans: [{ id: 2, name: 'Anual', offer: { key: 'anual01' }, current: true }, { id: 1, name: 'Mensual', offer: { key: 'mes01' }, current: false }],
  });
/** Esta trae la fecha en ISO, no en milisegundos. */
export const chargeDate = ({ day, sub, next }: { day: number; sub: string; next: number }) =>
  envelope('UPDATE_SUBSCRIPTION_CHARGE_DATE', day, {
    subscriber: { code: sub, name: 'Nombre Privado', email: 'compra@ejemplo.test' },
    subscription: { product: { id: PRODUCT, name: 'Producto' }, old_charge_day: 5, new_charge_day: 15, date_next_charge: new Date(ms(next)).toISOString(), status: 'ACTIVE' },
    plan: { id: 1, name: 'Mensual', offer: { code: 'mes01' } },
  });
