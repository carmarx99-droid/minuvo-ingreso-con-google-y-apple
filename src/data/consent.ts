import { LEGAL_VERSION } from '../legal/version.ts';
import { phoneStore } from './phone.ts';

/** Lo que autorizó en este teléfono. La prueba, con su fecha, queda en su cuenta; esto evita volver a preguntar. */
const agreedTo = phoneStore<string | null>('agreed', (raw) => (typeof raw === 'string' ? raw : null));
const adult = phoneStore<boolean>('adult', (raw) => raw === true);
/** `sent`: su cuenta ya lo sabe. */
export type Sensitive = { on: boolean; sent: boolean } | null;
/** Ánimo, energía, notas y revisiones en la nube. null: todavía no se le ha preguntado, y mientras tanto no salen del teléfono. */
const sensitive = phoneStore<Sensitive>('sensitive', (raw) => {
  const r = raw as { on?: unknown; sent?: unknown } | null;
  return typeof r?.on === 'boolean' ? { on: r.on, sent: r.sent === true } : null;
});

export const consent = {
  /** Es mayor de edad y autorizó el tratamiento de sus datos con el texto vigente. */
  given: () => agreedTo.get() === LEGAL_VERSION,
  give: () => { adult.set(true); agreedTo.set(LEGAL_VERSION); },
  isAdult: () => adult.get() || agreedTo.get() !== null,
  confirmAdult: () => adult.set(true),
  sensitive: sensitive.get,
  useSensitive: sensitive.use,
  /** Lo que acaba de decidir aquí. */
  decide: (on: boolean) => sensitive.set({ on, sent: false }),
  /** Lo que vale en su cuenta. */
  settled: (on: boolean) => { if (sensitive.get()?.on !== on || !sensitive.get()?.sent) sensitive.set({ on, sent: true }); },
  /** Otra persona puede entrar después en este mismo teléfono. */
  forget: () => { agreedTo.set(null); adult.set(false); sensitive.set(null); },
};
