// El jardín y la mascota de muestra. Sin esto se ve una flor abierta y a Brote quieto.
{
  const marcar = (botones, uno) => { for (const b of botones) b.setAttribute('aria-pressed', String(b === uno)); };

  const jardin = document.querySelector('[data-jardin]');
  const flores = [...jardin.querySelectorAll('.flores button')], recuerdos = [...jardin.querySelectorAll('figure')];
  flores.forEach((flor, i) => flor.addEventListener('click', () => {
    marcar(flores, flor);
    recuerdos.forEach((r, k) => { r.hidden = k !== i; });
  }));

  const mio = document.querySelector('[data-mio]');
  const dice = mio.querySelector('.mio-dice'), nombre = mio.querySelector('.mio-nombre'), toca = mio.querySelector('.mio-toca');
  const trajes = [...toca.children], brotes = [...toca.querySelectorAll('.brote')];
  const quejas = JSON.parse(mio.dataset.quejas);
  const horas = [...mio.querySelectorAll('[data-horas] button')], ropa = [...mio.querySelectorAll('[data-ropa] button')], colores = [...mio.querySelectorAll('[data-colores] button')];
  let frase = dice.textContent, toques = 0, gesto = 0, reloj = 0, calma = 0;
  const vueltas = new Map(horas.map((h, i) => [h, i ? 0 : 1]));

  mio.querySelector('input').addEventListener('input', (e) => {
    nombre.textContent = e.target.value.trim() || 'Brote';
    toca.setAttribute('aria-label', `Tocar a ${nombre.textContent}`);
  });
  for (const c of colores) c.addEventListener('click', () => { marcar(colores, c); for (const b of brotes) b.dataset.tint = c.dataset.tint; });
  ropa.forEach((r, i) => r.addEventListener('click', () => { marcar(ropa, r); trajes.forEach((t, k) => { t.hidden = k !== i; }); }));
  for (const h of horas) h.addEventListener('click', () => {
    marcar(horas, h);
    const frases = JSON.parse(h.dataset.frases), n = vueltas.get(h);
    vueltas.set(h, n + 1);
    clearTimeout(calma);
    toques = 0;
    delete dice.dataset.grito;
    dice.textContent = frase = frases[n % frases.length];
  });

  toca.addEventListener('click', () => {
    gesto = (gesto + 1 + Math.floor(Math.random() * 4)) % 5; // nunca el mismo dos veces
    for (const b of brotes) b.dataset.move = gesto;
    clearTimeout(reloj);
    reloj = setTimeout(() => { for (const b of brotes) delete b.dataset.move; }, 1300);
    toques += 1;
    const queja = toques >= 5;
    if (queja) { dice.dataset.grito = ''; dice.textContent = quejas[Math.floor((toques - 5) / 2) % quejas.length]; }
    clearTimeout(calma);
    calma = setTimeout(() => {
      toques = 0;
      if (!queja) return;
      delete dice.dataset.grito;
      dice.textContent = mio.dataset.perdona;
      calma = setTimeout(() => { dice.textContent = frase; }, 2600);
    }, 1600);
  });
}
