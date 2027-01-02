// El canal del enlace (?de=ig) sigue hasta la app y el pago, sin cookies ni terceros. Y dentro de una red social, se avisa.
{
  const de = new URLSearchParams(location.search).get('de');
  if (['ig', 'tt', 'fb', 'wa', 'ad1', 'ad2', 'ad3'].includes(de)) {
    for (const a of document.querySelectorAll('a[href^="https://app."], a[href^="https://pay.hotmart.com/"]')) {
      const to = new URL(a.href);
      to.searchParams.set(to.hostname === 'pay.hotmart.com' ? 'sck' : 'de', de);
      a.href = to.toString();
    }
  }
  const red = /Instagram/.test(navigator.userAgent) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(navigator.userAgent) ? 'Facebook'
    : /musical_ly|BytedanceWebview|trill_/.test(navigator.userAgent) ? 'TikTok' : null;
  if (red) {
    const aviso = document.createElement('p');
    aviso.className = 'en-red';
    aviso.textContent = `Estás dentro de ${red}. Para usar la app, abre esta página en Safari o Chrome: menú (⋯) y «Abrir en el navegador».`;
    document.body.prepend(aviso);
  }
}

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
  const helecho = sala.querySelectorAll('.linked-seat')[1];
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
    const arriba = helecho.dataset.state !== 'up';
    if (arriba) helecho.dataset.state = 'up'; else delete helecho.dataset.state;
    helecho.querySelector('span').textContent = arriba ? 'Lo levantó' : 'En el enfoque';
    for (const l of luces) l.toggleAttribute('data-on', !arriba);
    dice.textContent = arriba ? 'Le suena una alarma y su planta se inclina. Ustedes oyen un aviso bajito.' : 'Volvió. Están unidos otra vez.';
    levantar.textContent = arriba ? 'Ponerlo boca abajo otra vez' : 'Levantar el teléfono de Helecho';
  });
}

// La barra: transparente sobre la portada y esmerilada al bajar.
{
  const barra = document.querySelector('.cabecera');
  const mira = () => barra.toggleAttribute('data-arriba', scrollY < 8);
  addEventListener('scroll', mira, { passive: true });
  mira();
}
