import type { Page } from '@playwright/test';

/** Azar repetible: los mismos datos en cada corrida. */
function azar(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const suma = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dia = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
const TODOS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Un historial inventado hasta el viernes 25 de diciembre de 2026. «Caminar» sube el ánimo de verdad, los martes
 * se cumple más, y el resto es azar. Sirve para comprobar cada pantalla contra un dato conocido.
 */
export function historial(desde: string) {
  const r = azar(11);
  const sello = { user_id: 'u', created_at: `${desde}T12:00:00.000Z`, updated_at: `${desde}T12:00:00.000Z`, deleted_at: null, rev: 0 };
  const base = { ...sello, kind: 'habit', system_id: null, micro_seconds: 120, energy_level: 'medium', target_value: null, unit: null, due_on: null, paused_at: null };
  const habito = (id: string, title: string, micro_action: string, position: number, weekdays: number[], identity: string | null = null) =>
    ({ ...base, id, title, micro_action, position, weekdays, identity, history: [{ from: desde, weekdays, paused: false }] });
  const items = [
    habito('caminar', 'Caminar', 'Dar una vuelta corta', 1, TODOS, 'alguien que cuida su cuerpo'),
    habito('leer', 'Leer 15 minutos', 'Lee una página', 2, TODOS, 'alguien que lee'),
    habito('dibujar', 'Dibujar', 'Haz un trazo', 3, [1, 2, 3, 4, 5]),
    habito('ordenar', 'Ordenar el escritorio', 'Guarda tres cosas', 4, [1, 3, 5]),
  ];
  const logs = [];
  const days = [];
  for (let d = desde; d <= '2026-12-25'; d = suma(d, 1)) {
    const martes = dia(d) === 2;
    const hizo = items.filter((h, i) => (h.weekdays.includes(dia(d)) ? r() < (martes ? 0.95 : [0.55, 0.6, 0.45, 0.25][i]!) : false)).map((h) => h.id);
    for (const id of hizo) logs.push({ ...sello, id: `${id}-${d}`, item_id: id, local_date: d, level: 'full', value: null });
    const mood = Math.min(5, Math.max(1, Math.round((hizo.includes('caminar') ? 3.9 : 2.7) + (r() - 0.5) * 2.4)));
    if (r() < 0.9 && d < '2026-12-25')
      days.push({
        ...sello, id: `dia-${d}`, local_date: d, energy: null, mood, rested: r() < 0.04, mission_id: null, closing_energy: 1 + Math.floor(r() * 5),
        good_things: d >= '2026-12-21' ? [['Terminé el capítulo que tenía a medias', 'Almuerzo con mi hermana', 'El café de la tarde', 'Dormí ocho horas'][dia(d) - 1]!] : [], closed_at: `${d}T23:00:00.000Z`,
      });
  }
  const sesion = (id: string, local_date: string, minutes: number, kind = 'timer', dried = false) => ({
    ...sello, id, kind, title: null, item_id: null, local_date, started_at: `${local_date}T15:00:00.000Z`, ended_at: `${local_date}T16:00:00.000Z`,
    planned_seconds: minutes * 60, done_seconds: minutes * 60, strict: dried, dried,
  });
  return {
    items, item_logs: logs, day_states: days,
    focus_sessions: [sesion('s1', '2026-12-21', 25), sesion('s2', '2026-12-22', 50), sesion('s3', '2026-12-23', 15, 'timer', true), sesion('s4', '2026-12-24', 90, 'routine'), sesion('s5', '2026-12-24', 3, 'breathe')],
    path_steps: ['2026-12-21', '2026-12-22', '2026-12-24'].map((local_date, i) => ({ ...sello, id: `p${i}`, path_id: 'p', step_id: `${i}`, local_date })),
    card_reviews: Array.from({ length: 18 }, (_, i) => ({ ...sello, id: `r${i}`, card_id: `c${i}`, local_date: '2026-12-23', answer: 'good' })),
  };
}
/** Escribe directo en la base del teléfono y recarga. La app ya debe estar abierta. */
export async function llenar(page: Page, filas: Record<string, object[]>) {
  await page.evaluate((datos) => new Promise<void>((ok, mal) => {
    const abrir = indexedDB.open('app');
    abrir.onerror = () => mal(new Error('sin base'));
    abrir.onsuccess = () => {
      const tx = abrir.result.transaction(Object.keys(datos), 'readwrite');
      for (const [tabla, lista] of Object.entries(datos)) {
        tx.objectStore(tabla).clear();
        for (const fila of lista) tx.objectStore(tabla).put(fila);
      }
      tx.oncomplete = () => { abrir.result.close(); ok(); };
      tx.onerror = () => mal(new Error('no se pudo escribir'));
    };
  }), filas);
  await page.reload();
}
