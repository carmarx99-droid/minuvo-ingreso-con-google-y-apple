import { createHandler } from './handler.ts';

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}') as Record<string, string>;

Deno.serve(createHandler({
  hottok: (Deno.env.get('HOTMART_HOTTOK') ?? '').trim(),
  url: Deno.env.get('SUPABASE_URL') ?? '',
  secret: keys['default'] ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  // eslint-disable-next-line no-console -- es el registro de la función en Supabase
  log: (line) => console.log(line),
}));
