import { APP_ID } from '../../../src/config/brand.ts';
import { createHandler } from './handler.ts';

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}') as Record<string, string>;
const secret = (name: string) => (Deno.env.get(name) ?? '').trim();
/** De la cuenta de desarrollo de Apple. Las tres, o ninguna. */
const [team, key, p8] = [secret('APPLE_TEAM_ID'), secret('APPLE_KEY_ID'), secret('APPLE_KEY_P8')];

Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL') ?? '',
  secret: keys['default'] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  revenuecat: secret('REVENUECAT_SECRET'),
  hook: secret('REVENUECAT_HOOK').replace(/^Bearer /i, ''),
  ...(team && key && p8 ? { apple: { app: APP_ID, team, key, p8 } } : {}),
  // eslint-disable-next-line no-console -- es el registro de la función en Supabase
  log: (line) => console.log(line),
}));
