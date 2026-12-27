# App

Necesitas Node 22.13 o posterior.

1. `npm install`
2. `npm run dev` abre la muestra en el navegador.
3. `npm run check` verifica tipos, lint, pruebas y compilación.
4. `npm run e2e` la prueba entera en un navegador real. Necesita Linux y Postgres 16: levanta una nube local. Estas son sus partes:
5. `npm run e2e -- sync` prueba la cuenta con dos teléfonos.
6. `npm run e2e -- conectores` prueba calendario, enlaces, Markdown, Anki y webhook.
7. `npm run e2e -- entrada` prueba la bienvenida, el recorrido, los planes y Google con un proveedor simulado.
8. `npm run test:hotmart` y `npm run e2e -- cobro` prueban el cobro, sin tocar Hotmart.
9. `npm run e2e -- legal admin` prueba las autorizaciones y que solo quien administra pueda usar el panel.
10. `npm run e2e -- luz captura` prueba los ambientes, las escenas, el movimiento y la lectura de frases.
11. `npm run web` genera la página de venta y las legales en `web/dist`.

La dirección y la clave pública de Supabase van en `src/config/cloud.ts`; vacías, la app funciona sin cuenta. Las tablas están en `supabase/migrations`.

Los enlaces de pago, el dominio, el correo de soporte y los datos de quien vende van en `src/config/launch.ts`, o en la app, en Más, Administración, Datos: ahí valen al momento, sin compilar. Para administrar, entra una vez a la app y corre en el editor SQL de Supabase: `select make_admin('tu@correo');`

Google y Apple se activan en Supabase, sin tocar la app: la app pregunta cuáles están encendidos. En Google Cloud, la dirección de regreso es la de Supabase terminada en `/auth/v1/callback`; en Supabase, la de la app va en Redirect URLs. El secreto se escribe solo en Supabase. El aviso de Hotmart lo recibe `supabase/functions/hotmart`; `calendar` entrega el calendario de cada persona, `relay` envía los avisos a su webhook y `health` dice si lo configurado en el panel está listo.

Para cambiar el nombre, edita `src/config/brand.ts`. Las reglas de trabajo están en `CLAUDE.md`.
