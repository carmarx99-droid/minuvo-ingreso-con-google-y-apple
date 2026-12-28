import { APP_DOMAIN } from '../../../src/config/brand.ts';
import { createHandler } from './handler.ts';
import type { Keys } from './services.ts';

const all = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}') as Record<string, string>;
/** Las dos claves de un servicio, guardadas en Supabase (Edge Functions, Secrets). */
const pair = (name: string): Keys | undefined => {
  const [id, secret] = [Deno.env.get(`${name}_CLIENT_ID`)?.trim(), Deno.env.get(`${name}_CLIENT_SECRET`)?.trim()];
  return id && secret ? { id, secret } : undefined;
};
const [google, outlook, notion] = [pair('GOOGLE_CALENDAR'), pair('MICROSOFT'), pair('NOTION')];

Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL') ?? '',
  secret: all['default'] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  done: `https://app.${APP_DOMAIN}/`,
  keys: { ...(google ? { google } : {}), ...(outlook ? { outlook } : {}), ...(notion ? { notion } : {}) },
  // eslint-disable-next-line no-console -- es el registro de la función en Supabase
  log: (line) => console.log(line),
}));
