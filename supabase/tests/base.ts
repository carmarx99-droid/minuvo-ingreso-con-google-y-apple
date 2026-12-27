import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { v4 } from 'uuid';

const MIGRATIONS = join(import.meta.dirname, '../migrations');

/** Una base Postgres en memoria con lo mínimo que Supabase ya trae, y nuestras migraciones encima. */
export async function openServer() {
  const pg = new PGlite();
  await pg.exec(`
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, created_at timestamptz default now(), last_sign_in_at timestamptz);
    create role anon; create role authenticated; create role service_role;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  `);
  for (const file of readdirSync(MIGRATIONS).sort()) await pg.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));

  type Row = Record<string, unknown>;
  const sql = async <T = Row>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows;
  /** Corre algo con los permisos de una persona, o sin sesión con `null`. */
  const as = async <T>(uid: string | null, work: () => Promise<T>): Promise<T> => {
    await pg.exec(`set role ${uid ? 'authenticated' : 'anon'}; set app.uid = '${uid ?? ''}'`);
    try {
      return await work();
    } finally {
      await pg.exec('reset role; reset app.uid');
    }
  };
  /** Una cuenta que ya autorizó todo, salvo que se pida sin nada. */
  const person = async (email?: string, confirmed = true, agreed = true) => {
    const id = v4();
    await sql('insert into auth.users values ($1, $2, $3)', [id, email ?? `${id}@ejemplo.test`, confirmed ? new Date().toISOString() : null]);
    if (agreed) await as(id, () => sql(`select give_consent('1'), set_sensitive(true, '1')`));
    return id;
  };
  type Change = [table: string, row: Row];
  const push = (uid: string | null, changes: Change[]) =>
    as(uid, async () => (await sql<{ r: [string, string, string][] }>('select push_changes($1) r', [JSON.stringify(changes)]))[0]!.r);
  const pull = (uid: string | null, since = 0, max = 1000) =>
    as(uid, async () => (await sql<{ r: { rows: Change[]; cursor: number; more: boolean } }>('select pull_changes($1, $2) r', [since, max]))[0]!.r);
  return { sql, as, person, push, pull, close: () => pg.close() };
}
export type Server = Awaited<ReturnType<typeof openServer>>;

const at = (n: number) => new Date(Date.UTC(2026, 0, 1, 10, n)).toISOString();
/** Una fila mínima válida de cada tabla, editada en el minuto `n`. */
export const row = (n: number, extra: Record<string, unknown>) => ({ id: v4(), created_at: at(0), updated_at: at(n), ...extra });
export const habit = (n: number, extra: Record<string, unknown> = {}) =>
  row(n, { kind: 'habit', title: 'Leer', micro_action: 'Abrir el libro', weekdays: [1, 2], history: [], ...extra });
