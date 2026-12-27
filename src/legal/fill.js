// Completa los datos de quien responde con lo guardado en Administración. Sin respuesta, la página queda como se compiló.
const cloud = '%CLOUD%';
if (cloud.url)
  fetch(`${cloud.url}/rest/v1/rpc/launch_settings`, { method: 'POST', body: '{}', headers: { apikey: cloud.key, 'Content-Type': 'application/json' } })
    .then((reply) => (reply.ok ? reply.json() : null))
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
    })
    .catch(() => undefined);
