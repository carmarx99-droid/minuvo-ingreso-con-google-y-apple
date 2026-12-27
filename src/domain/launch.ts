/** Quién vende y responde por los datos. La ley pide que esté en la política de datos. Vacío: todavía falta. */
export interface Owner {
  /** Nombre completo o razón social. */
  name: string;
  nit: string;
  city: string;
  /** Para notificaciones. */
  address: string;
  phone: string;
  /** El correo de soporte. */
  email: string;
  /** Desde cuándo rigen las páginas legales: «15 de enero de 2027». */
  since: string;
  /** El dominio, sin https ni barra: ejemplo.com. */
  site: string;
}
export const OWNER_KEYS = ['name', 'nit', 'city', 'address', 'phone', 'email', 'since', 'site'] as const satisfies readonly (keyof Owner)[];

export interface Launch {
  /** Enlaces de pago de Hotmart. Vacíos: la compra todavía no se puede abrir. */
  year: string;
  month: string;
  /** Pase Fundador: un solo pago. Vacío: no se ofrece. */
  founder: string;
  founder_price: number;
  owner: Owner;
}

/** Un enlace de pago solo puede ir a Hotmart. Cualquier otra cosa cuenta como que falta. */
export function payUrl(text: string): string {
  const clean = text.trim();
  if (!URL.canParse(clean)) return '';
  const { protocol, hostname, username, password } = new URL(clean);
  return protocol === 'https:' && /(^|\.)hotmart\.com$/.test(hostname) && !username && !password ? clean : '';
}
const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 200) : '');

/** Lo del servidor, y para lo que falte, lo escrito en el código. */
export function readLaunch(raw: unknown, base: Launch): Launch {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Launch, unknown>>;
  const owner = (typeof r.owner === 'object' && r.owner !== null ? r.owner : {}) as Partial<Record<keyof Owner, unknown>>;
  const link = (v: unknown) => (typeof v === 'string' ? payUrl(v) : '');
  const price = typeof r.founder_price === 'number' && r.founder_price >= 1 && r.founder_price < 10_000 ? r.founder_price : base.founder_price;
  return {
    year: link(r.year) || base.year, month: link(r.month) || base.month, founder: link(r.founder) || base.founder, founder_price: price,
    owner: Object.fromEntries(OWNER_KEYS.map((k) => [k, text(owner[k]) || base.owner[k]])) as unknown as Owner,
  };
}
/** Lo que la política no puede callar. El dominio no hace falta para publicarla. */
export const ownerGaps = (owner: Owner) => OWNER_KEYS.filter((k) => k !== 'site' && !owner[k]);
