// La pila de muestra: las tareas pasan a mañana de una en una y vuelven al subirla. El cupo es el de la app (`keepFor`).
{
  const pila = document.querySelector('[data-pila]');
  const bateria = pila.querySelector('.battery'), control = pila.querySelector('input');
  const [hoy, otro] = pila.querySelectorAll('ul');
  const tareas = [...pila.querySelectorAll('li')].sort((a, b) => a.dataset.orden - b.dataset.orden);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const globo = pila.querySelector('.globo'), mascota = pila.querySelector('.pila-mascota'), sonido = pila.querySelector('.sonido');
  const DICE = { low: 'Hoy vamos suavecito', medium: 'Vamos a buen paso', high: 'Hoy hay para más' };
  const SALUDOS = ['Un poco también cuenta', 'Aquí nada vuelve a cero', 'Me alegra verte'];
  const NOMBRES = {};
  for (const b of pila.querySelectorAll('[data-de]')) NOMBRES[b.dataset.de] = b.textContent;
  let audio = null, saluda = 0, reloj = 0;

  // Un «pop» corto por cada tarea que se mueve, hecho en el equipo: no se descarga nada.
  const pop = (cuando, nota) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + cuando;
    o.frequency.setValueAtTime(nota, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.14);
  };

  const poner = () => {
    const v = Number(control.value), nivel = v < 34 ? 'low' : v < 67 ? 'medium' : 'high';
    const caben = 1 + Math.round(Math.min(1, Math.max(0, (v - 17) / 66)) * (tareas.length - 1));
    bateria.style.setProperty('--v', String(v / 100));
    if (bateria.dataset.level === nivel && bateria.dataset.caben === String(caben)) return;
    bateria.dataset.level = nivel;
    bateria.dataset.caben = String(caben);
    pila.dataset.nivel = nivel;
    control.setAttribute('aria-valuetext', NOMBRES[nivel]);
    for (const b of pila.querySelectorAll('[data-de]')) b.setAttribute('aria-pressed', String(b.dataset.de === nivel));
    for (const s of pila.querySelectorAll('[data-caben]:not(.battery)')) s.hidden = s.dataset.caben !== String(caben);
    clearTimeout(reloj);
    globo.textContent = DICE[nivel];
    const antes = tareas.map((t) => t.getBoundingClientRect());
    const cambian = tareas.filter((t, i) => t.parentElement !== (i < caben ? hoy : otro));
    tareas.forEach((t, i) => (i < caben ? hoy : otro).append(t));
    // Salen primero las menos urgentes; vuelven primero las más urgentes.
    if (cambian.length && cambian[0].parentElement === otro) cambian.reverse();
    if (audio && sonido.getAttribute('aria-pressed') === 'true') cambian.forEach((_, i) => pop(i * 0.11, 520 + i * 60));
    if (quieto.matches) return;
    tareas.forEach((t, i) => {
      const { left, top } = t.getBoundingClientRect(), x = antes[i].left - left, y = antes[i].top - top;
      const turno = Math.max(0, cambian.indexOf(t));
      if (x || y) t.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, { duration: 460, delay: turno * 110, fill: 'backwards', easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  };
  control.addEventListener('input', poner);
  for (const b of pila.querySelectorAll('[data-pon]')) b.addEventListener('click', () => { control.value = b.dataset.pon; poner(); });
  control.value = control.defaultValue; // al volver atrás, el navegador recuerda otra posición

  mascota.addEventListener('click', () => {
    globo.textContent = SALUDOS[saluda++ % SALUDOS.length];
    for (const b of mascota.querySelectorAll('.brote')) b.dataset.move = ['0', '1', '3', '4'][saluda % 4];
    clearTimeout(reloj);
    reloj = setTimeout(() => {
      for (const b of mascota.querySelectorAll('.brote')) delete b.dataset.move;
      globo.textContent = DICE[pila.dataset.nivel];
    }, 1800);
  });

  if ('AudioContext' in window) {
    sonido.hidden = false;
    sonido.addEventListener('click', () => {
      const si = sonido.getAttribute('aria-pressed') !== 'true';
      sonido.setAttribute('aria-pressed', String(si));
      audio ??= new AudioContext();
      if (si) { void audio.resume(); pop(0, 660); }
    });
  }
}
