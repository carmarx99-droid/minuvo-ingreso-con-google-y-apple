// El jardín de muestra: tocar una flor abre su recuerdo. Sin esto se ve una abierta.
{
  const jardin = document.querySelector('[data-jardin]');
  const flores = [...jardin.querySelectorAll('.flores button')], recuerdos = [...jardin.querySelectorAll('figure')];
  flores.forEach((flor, i) => flor.addEventListener('click', () => {
    for (const b of flores) b.setAttribute('aria-pressed', String(b === flor));
    recuerdos.forEach((r, k) => { r.hidden = k !== i; });
  }));
}
