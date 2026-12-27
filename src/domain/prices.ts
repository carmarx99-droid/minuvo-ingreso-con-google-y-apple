const cents = (n: number) => Math.round(n * 100);

/** Lo que se puede decir de los dos planes, en dólares. Todo se redondea en contra: nunca prometer de más. */
export function priceFacts({ month, year }: { month: number; year: number }) {
  const twelve = cents(month) * 12;
  const saved = twelve - cents(year);
  return {
    /** Doce meses pagados uno a uno. */
    twelve: twelve / 100,
    saved: saved / 100,
    percent: Math.floor((saved / twelve) * 100),
    perMonth: Math.ceil(cents(year) / 12) / 100,
    perDay: Math.ceil(cents(year) / 365) / 100,
    /** Cuánto es el anual de esos doce meses, de 0 a 1. */
    share: cents(year) / twelve,
  };
}

/** Como los escribe Hotmart: US$39 y US$6.99. */
export const usd = (n: number) => `US$${cents(n) % 100 ? n.toFixed(2) : n.toFixed(0)}`;
