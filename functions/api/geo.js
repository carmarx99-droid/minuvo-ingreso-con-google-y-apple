// Cloudflare Pages: desde qué país se abre la página, para mostrar pesos en Colombia. Usa solo la cabecera que pone Cloudflare; no guarda nada.
/** @param {{ request: Request }} context */
export function onRequestGet({ request }) {
  const country = request.headers.get('CF-IPCountry') || 'US';
  // `_headers` no aplica a las funciones: sus encabezados van aquí.
  return Response.json({ country, currency: country === 'CO' ? 'COP' : 'USD' }, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
