// La pila de muestra: al deslizarla, las tareas que no caben pasan a otro día y vuelven al subirla. Los cortes son los de la app.
{
  const pila = document.querySelector('[data-pila]');
  const bateria = pila.querySelector('.battery'), control = pila.querySelector('input');
  const [hoy, otro] = pila.querySelectorAll('ul');
  const tareas = [...pila.querySelectorAll('li')].sort((a, b) => a.dataset.orden - b.dataset.orden);
  const NIVELES = ['low', 'medium', 'high'];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  const poner = () => {
    const v = Number(control.value), nivel = v < 34 ? 'low' : v < 67 ? 'medium' : 'high';
    bateria.style.setProperty('--v', String(v / 100));
    if (bateria.dataset.level === nivel) return;
    bateria.dataset.level = nivel;
    for (const s of pila.querySelectorAll('[data-si]')) {
      s.hidden = s.dataset.si !== nivel;
      if (!s.hidden) control.setAttribute('aria-valuetext', s.querySelector('strong').textContent.replace('.', ''));
    }
    const antes = tareas.map((t) => t.getBoundingClientRect());
    for (const t of tareas) (NIVELES.indexOf(t.dataset.cabe) <= NIVELES.indexOf(nivel) ? hoy : otro).append(t);
    if (quieto.matches) return;
    tareas.forEach((t, i) => {
      const { left, top } = t.getBoundingClientRect(), x = antes[i].left - left, y = antes[i].top - top;
      if (x || y) t.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  };
  control.addEventListener('input', poner);
  control.value = control.defaultValue; // al volver atrás, el navegador recuerda otra posición
}
