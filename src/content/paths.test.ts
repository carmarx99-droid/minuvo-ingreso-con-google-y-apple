import { expect, it } from 'vitest';
import { IDENTITY_MAX, NEXT_QUESTION, tidyIdentity } from '../domain/index.ts';
import { GOAL_IDEAS } from './goals.ts';
import { IDENTITIES } from './identities.ts';
import { PATHS } from './paths.ts';
import { QUESTIONS } from './questions.ts';

it('cuatro caminos de siete días, con pasos completos e identificadores únicos', () => {
  expect(PATHS.map((p) => p.steps.length)).toEqual([7, 7, 7, 7]);
  const steps = PATHS.flatMap((p) => p.steps);
  expect(new Set(steps.map((s) => s.id)).size).toBe(28);
  for (const s of steps) {
    expect(s.title.length, s.title).toBeLessThanOrEqual(30);
    expect(s.action && s.why, s.id).toBeTruthy();
  }
});
it('sirven para cualquiera: sin culpa y sin datos de una persona en particular', () => {
  const text = PATHS.flatMap((p) => [p.name, p.note, ...p.steps.flatMap((s) => [s.title, s.action, s.why])]).concat(IDENTITIES, GOAL_IDEAS.map((g) => g.name), QUESTIONS.map((q) => q.text)).join('\n');
  expect(text).not.toMatch(/fallaste|perdiste|racha|vencid|deber[ií]as/i);
  expect(text).not.toMatch(/inglés|guitarra|youtube|universidad|202\d|tablet|\b\d{1,2}:\d{2}\b/i);
});
it('las ideas de identidad caben y quedan como la persona las escribiría', () => {
  for (const idea of IDENTITIES) {
    expect(tidyIdentity(idea)).toBe(idea);
    expect(idea.length).toBeLessThanOrEqual(IDENTITY_MAX);
  }
});
it('las preguntas de la revisión caben y una pasa a la semana siguiente', () => {
  for (const q of QUESTIONS) expect(q.text.length).toBeLessThanOrEqual(140);
  expect(QUESTIONS.at(-1)?.id).toBe(NEXT_QUESTION);
  for (const g of GOAL_IDEAS) expect(g.target === null || g.target > 0).toBe(true);
});
