// Dólares o pesos. Se pregunta el país sin frenar la página; si no responde, quedan los dólares. No guarda nada en el equipo.
{
  const precios = document.getElementById('precios');
  const botones = [...precios.querySelectorAll('[data-elige]')];
  let elegida = false;
  const poner = (moneda) => {
    precios.dataset.moneda = moneda;
    for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.elige === moneda));
  };
  for (const b of botones) b.addEventListener('click', () => { elegida = true; poner(b.dataset.elige); });
  precios.querySelector('.monedas').hidden = false;
  // En el equipo de quien programa no existe la función.
  if (location.hostname !== 'localhost') {
    fetch('/api/geo', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
      .then((geo) => { if (geo?.currency === 'COP' && !elegida) poner('cop'); })
      .catch(() => undefined);
  }
}
