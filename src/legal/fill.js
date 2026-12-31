// Completa los datos de quien responde con lo guardado en Administración. Sin respuesta, la página queda como se compiló.
const cloud = '%CLOUD%';

// En la página de ventas, además: cuenta la visita y el toque en comprar, sin cookies ni identificadores.
if (cloud.url && document.querySelector('[data-fundador]')) {
  const via = new URLSearchParams(location.search).get('de');
  const contar = (what) => {
    if (navigator.webdriver) return; // los robots y las pruebas no cuentan
    const hoy = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(`contado.${what}`) === hoy) return;
      localStorage.setItem(`contado.${what}`, hoy);
    } catch { /* sin almacenamiento, se cuenta igual */ }
    fetch(`${cloud.url}/rest/v1/rpc/count_event`, { method: 'POST', keepalive: true, body: JSON.stringify({ what, via }), headers: { apikey: cloud.key, 'Content-Type': 'application/json' } })
      .catch(() => undefined);
  };
  contar('page');
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="https://pay.hotmart.com/"]')) contar('tap_buy'); });
}
// Un parpadeo de la red no puede dejar la política sin responsable ni esconder el Pase Fundador: se intenta hasta tres veces.
const pide = (quedan) => fetch(`${cloud.url}/rest/v1/rpc/launch_settings`, { method: 'POST', body: '{}', headers: { apikey: cloud.key, 'Content-Type': 'application/json' } })
  .then((reply) => { if (!reply.ok) throw new Error(String(reply.status)); return reply.json(); })
  .catch((error) => {
    if (quedan <= 1) throw error;
    return new Promise((sigue) => setTimeout(sigue, 1000)).then(() => pide(quedan - 1));
  });
if (cloud.url)
  pide(3)
    .then((data) => {
      for (const [key, value] of Object.entries(data?.owner ?? {})) {
        if (typeof value !== 'string' || !value.trim()) continue;
        for (const old of document.querySelectorAll(`[data-owner="${CSS.escape(key)}"]`)) {
          const next = document.createElement(key === 'email' ? 'a' : 'span');
          if (key === 'email') next.href = `mailto:${value}`;
          next.dataset.owner = key;
          next.textContent = value;
          old.replaceWith(next);
        }
      }
      showFounder(data);
    })
    .catch(() => undefined);

// El Pase Fundador se ve siempre. Mientras no tenga enlace de pago, su botón avisa en vez de llevar a una página que no existe.
document.querySelector('[data-pronto]')?.addEventListener('click', () => {
  document.querySelector('[data-aviso]').textContent = 'Disponible pronto. Hoy ya puedes abrir lo mismo con el plan anual o el mensual.';
});
// Con enlace de Hotmart y cupos contados, el botón lleva al pago. Con los cupos completos, deja de ofrecerse.
function showFounder(data) {
  const card = document.querySelector('[data-fundador]');
  if (!card || !data?.founder) return;
  let to;
  try { to = new URL(data.founder); } catch { return; }
  if (to.protocol !== 'https:' || !/(^|\.)hotmart\.com$/.test(to.hostname)) return;
  if (!(data.founder_left > 0)) { card.hidden = true; return; }
  const via = new URLSearchParams(location.search).get('de');
  if (['ig', 'tt', 'fb', 'wa', 'ad1', 'ad2', 'ad3'].includes(via)) to.searchParams.set('sck', via);
  const go = card.querySelector('[data-ir]');
  go.href = to.toString();
  go.hidden = false;
  card.querySelector('[data-pronto]').hidden = true;
  card.querySelector('[data-aviso]').textContent = '';
  card.querySelector('[data-precio]').textContent = `US$${Number(data.founder_price).toFixed(2)}`;
  card.querySelector('[data-quedan]').textContent = `Quedan ${data.founder_left} de 20.`;
  // Y arriba, en la portada, su precio en vez del anual: es la mejor oferta mientras queden cupos.
  const portada = document.querySelector('[data-plus]');
  if (portada) portada.textContent = `Pase Fundador: ${card.querySelector('[data-precio]').textContent} una sola vez, quedan ${data.founder_left} de 20.`;
}
