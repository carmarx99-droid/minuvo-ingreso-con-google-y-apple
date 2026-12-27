// Lo que se mueve al bajar por la página, y la sala de muestra. Sin esto, todo se lee igual.
{
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !quieto.matches) {
    const mira = new IntersectionObserver((vistos) => {
      for (const v of vistos) if (v.isIntersecting) { v.target.dataset.entra = 'si'; mira.unobserve(v.target); }
    }, { rootMargin: '0px 0px -8%' });
    for (const e of document.querySelectorAll('[data-entra]')) {
      if (e.getBoundingClientRect().top > innerHeight) { e.dataset.entra = 'no'; mira.observe(e); }
    }
  }

  const sala = document.querySelector('[data-sala]');
  const plantas = [...sala.querySelectorAll('.brote')];
  const luces = sala.querySelectorAll('.linked-light');
  const leo = sala.querySelectorAll('.linked-seat')[1];
  const dice = sala.querySelector('.sala-dice');
  const levantar = sala.querySelector('[data-levantar]');
  const GESTOS = ['0', '1', '3', '4'];
  let ultimo = '', reloj = 0, tocada = false;

  const saludan = () => {
    const otros = GESTOS.filter((g) => g !== ultimo);
    ultimo = otros[Math.floor(Math.random() * otros.length)];
    for (const p of plantas) p.dataset.move = ultimo;
    clearTimeout(reloj);
    reloj = setTimeout(() => { for (const p of plantas) delete p.dataset.move; }, 1300);
  };
  for (const b of sala.querySelectorAll('.linked-pet')) b.addEventListener('click', () => { tocada = true; saludan(); });
  // Una muestra sola, la primera vez que se ve.
  if ('IntersectionObserver' in window) new IntersectionObserver(([v], yo) => {
    if (!v.isIntersecting) return;
    yo.disconnect();
    setTimeout(() => { if (!tocada) saludan(); }, 900);
  }, { threshold: 0.6 }).observe(sala);

  levantar.addEventListener('click', () => {
    const arriba = leo.dataset.state !== 'up';
    if (arriba) leo.dataset.state = 'up'; else delete leo.dataset.state;
    leo.querySelector('span').textContent = arriba ? 'Lo levantó' : 'En el enfoque';
    for (const l of luces) l.toggleAttribute('data-on', !arriba);
    dice.textContent = arriba ? 'A Leo le suena la alarma y su planta se inclina. A los demás les suena un aviso bajito.' : 'Volvió. Están unidos otra vez.';
    levantar.textContent = arriba ? 'Ponerlo boca abajo otra vez' : 'Levantar el teléfono de Leo';
  });
}
