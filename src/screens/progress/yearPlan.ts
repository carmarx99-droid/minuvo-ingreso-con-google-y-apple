import { phoneStore } from '../../data/phone.ts';
import { PLANS, readActivity, SIM, type Activity, type PlanId } from '../../domain/index.ts';
import { simulator as t } from '../../i18n/simulator.ts';

/** Lo último que se probó en «Tu año con 10 minutos». Un ensayo de este teléfono: ni se sincroniza ni entra en la copia. */
export interface YearPlan extends Record<PlanId, Activity> { chosen: PlanId; minutes: number }

export const yearPlan = phoneStore<YearPlan>('year', (raw) => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof YearPlan, unknown>>;
  const minutes = typeof r.minutes === 'number' && r.minutes >= SIM.min && r.minutes <= SIM.max ? Math.round(r.minutes) : SIM.start;
  return {
    chosen: PLANS.find((p) => p === r.chosen) ?? 'own', minutes,
    own: readActivity(r.own) ?? { name: '', measure: null },
    read: readActivity(r.read) ?? t.guides.read,
    language: readActivity(r.language) ?? t.guides.language,
  };
});
