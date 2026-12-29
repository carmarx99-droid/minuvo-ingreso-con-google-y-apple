const cents = (n: number) => Math.round(n * 100);

/** Lo que se puede decir de los dos planes, en dólares. El ahorro se explica una sola vez y se redondea en contra: nunca prometer de más. */
export function priceFacts({ month, year }: { month: number; year: number }) {
  const twelve = cents(month) * 12;
  return {
    /** Doce meses pagados uno a uno. */
    twelve: twelve / 100,
    percent: Math.floor(((twelve - cents(year)) / twelve) * 100),
  };
}

/** Como los escribe Hotmart: US$39 y US$6.99. */
export const usd = (n: number) => `US$${cents(n) % 100 ? n.toFixed(2) : n.toFixed(0)}`;
