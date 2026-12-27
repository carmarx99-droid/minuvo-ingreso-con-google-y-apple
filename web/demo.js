// La demostración de la portada: elegir algo, ver su versión corta y marcarlo. Brote crece con cada una, como en la app.
{
  const demo = document.querySelector('.demo');
  const fichas = [...demo.querySelectorAll('.fichas button')];
  const [antes, corta] = demo.querySelectorAll('.corta span, .corta strong');
  const hecho = demo.querySelector('[data-hecho]');
  let listo = false;

  const elegir = (ficha) => {
    listo = false;
    for (const f of fichas) f.setAttribute('aria-pressed', String(f === ficha));
    antes.textContent = 'Hoy basta con esto:';
    corta.textContent = ficha.dataset.corta;
    hecho.textContent = 'Ya lo hice';
  };
  for (const f of fichas) f.addEventListener('click', () => elegir(f));

  hecho.addEventListener('click', () => {
    if (listo) return elegir(fichas[(fichas.findIndex((f) => f.getAttribute('aria-pressed') === 'true') + 1) % fichas.length]);
    listo = true;
    demo.dataset.etapa = String(Math.min(4, Number(demo.dataset.etapa) + 1));
    antes.textContent = 'Hecho.';
    corta.textContent = 'Un poco también cuenta. Si quieres seguir, sigues; si no, ya cumpliste.';
    hecho.textContent = 'Probar con otra';
    const brote = demo.querySelector(`.brote[data-stage="${demo.dataset.etapa}"] .brote-hop`);
    brote.removeAttribute('data-on');
    brote.getBoundingClientRect(); // reinicia el saltito
    brote.setAttribute('data-on', 'true');
  });
}
