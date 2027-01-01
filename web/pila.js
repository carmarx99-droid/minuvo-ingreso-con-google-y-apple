// La pila de muestra: al deslizarla, las tareas pasan a mañana de una en una y vuelven al subirla. El cupo es el de la app (`keepFor`).
{
  const pila = document.querySelector('[data-pila]');
  const bateria = pila.querySelector('.battery'), control = pila.querySelector('input');
  const [hoy, otro] = pila.querySelectorAll('ul');
  const tareas = [...pila.querySelectorAll('li')].sort((a, b) => a.dataset.orden - b.dataset.orden);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  const poner = () => {
    const v = Number(control.value), nivel = v < 34 ? 'low' : v < 67 ? 'medium' : 'high';
    const caben = 1 + Math.round(Math.min(1, Math.max(0, (v - 17) / 66)) * (tareas.length - 1));
    bateria.style.setProperty('--v', String(v / 100));
    if (bateria.dataset.level === nivel && bateria.dataset.caben === String(caben)) return;
    bateria.dataset.level = nivel;
    bateria.dataset.caben = String(caben);
    for (const s of pila.querySelectorAll('[data-si]')) {
      s.hidden = s.dataset.si !== nivel;
      if (!s.hidden) control.setAttribute('aria-valuetext', s.textContent.replace('.', '').trim());
    }
    for (const s of pila.querySelectorAll('[data-caben]:not(.battery)')) s.hidden = s.dataset.caben !== String(caben);
    const antes = tareas.map((t) => t.getBoundingClientRect());
    tareas.forEach((t, i) => (i < caben ? hoy : otro).append(t));
    if (quieto.matches) return;
    tareas.forEach((t, i) => {
      const { left, top } = t.getBoundingClientRect(), x = antes[i].left - left, y = antes[i].top - top;
      if (x || y) t.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  };
  control.addEventListener('input', poner);
  control.value = control.defaultValue; // al volver atrás, el navegador recuerda otra posición
}
