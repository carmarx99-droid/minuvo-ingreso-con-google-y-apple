import { createHandler } from './handler.ts';

Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL') ?? '',
  // eslint-disable-next-line no-console -- es el registro de la función en Supabase
  log: (line) => console.log(line),
}));
