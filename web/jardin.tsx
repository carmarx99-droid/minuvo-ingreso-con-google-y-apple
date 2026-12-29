import type { ReactNode } from 'react';
import { flowerFor, type Tint } from '../src/domain/index.ts';
import { bloomOf, plantFor } from '../src/screens/grow/Trail.tsx';
import { Plant } from '../src/ui/Plant.tsx';

/** Las «fotos» de la muestra van dibujadas: no son de nadie. */
const META = (
  <svg viewBox="0 0 320 200" aria-hidden="true">
    <path fill="var(--foto-1)" d="M0 0h320v200H0z" /><circle cx="226" cy="92" r="34" fill="var(--foto-2)" />
    <path fill="var(--foto-3)" d="M0 122q70-46 150-14t170-18v110H0z" /><path fill="var(--foto-4)" d="M0 150q90-28 180-10t140-8v68H0z" />
    <path fill="var(--foto-5)" d="M132 200 158 138h10l44 62z" />
    <path stroke="var(--foto-6)" strokeWidth="5" strokeLinecap="round" d="M118 172V84M222 172V84" /><path fill="var(--foto-7)" d="M114 82h112v24H114z" />
    <path stroke="var(--foto-8)" strokeWidth="5" strokeLinecap="round" d="M136 94h68" />
  </svg>
);
const GUITARRA = (
  <svg viewBox="0 0 320 200" aria-hidden="true">
    <path fill="var(--foto-9)" d="M0 0h320v200H0z" /><path fill="var(--foto-10)" d="M34 26h92v84H34z" /><path stroke="var(--foto-11)" strokeWidth="5" d="M80 26v84M34 68h92" />
    <path fill="var(--foto-12)" d="M0 158h320v42H0z" /><path fill="var(--foto-13)" d="M150 128h120v36H150z" />
    <g transform="rotate(24 214 106)"><path fill="var(--foto-6)" d="M208 12h12v84h-12z" /><circle cx="214" cy="106" r="24" fill="var(--foto-14)" /><circle cx="214" cy="140" r="31" fill="var(--foto-14)" /><circle cx="214" cy="124" r="10" fill="var(--foto-15)" /><path fill="var(--foto-15)" d="M203 152h22v5h-22zM205 6h18v12h-18z" /></g>
  </svg>
);
const MESA = (
  <svg viewBox="0 0 320 200" aria-hidden="true">
    <path fill="var(--foto-16)" d="M0 0h320v200H0z" /><circle cx="70" cy="56" r="22" fill="var(--foto-17)" /><path fill="var(--foto-18)" d="M0 98q80-22 160-4t160-6v60H0z" />
    <path fill="var(--foto-19)" d="M0 146h320v54H0z" />
    <path fill="var(--foto-20)" d="M62 112h50v28q0 14-14 14H76q-14 0-14-14z" /><path fill="none" stroke="var(--foto-20)" strokeWidth="7" d="M112 120h8q8 0 8 9t-8 9h-8" />
    <path fill="none" stroke="var(--foto-20)" strokeWidth="4" strokeLinecap="round" d="M78 100q-6-8 0-16M96 100q-6-8 0-16" />
    <path fill="var(--foto-21)" d="M176 150q30-14 58 0 28-14 58 0v18q-30-12-58 0-28-12-58 0z" /><path stroke="var(--foto-22)" strokeWidth="3" d="M234 150v18" />
  </svg>
);
const FLORES: [meta: string, dias: number, color: Tint, dia: string, nota: string, foto: ReactNode][] = [
  ['Menos celular', 7, 'peach', '18 de enero', 'Volví a desayunar mirando por la ventana.', MESA],
  ['Mi primera canción', 14, 'rose', '2 de febrero', 'La toqué completa. Mi mamá la reconoció.', GUITARRA],
  ['Correr 5 km', 30, 'sky', '14 de marzo', 'Llegué sin parar. En enero no corría ni una cuadra.', META],
];

export const Jardin = () => (
  <section className="ancho seccion jardin" id="tu-jardin" aria-labelledby="jardin-titulo">
    <div className="jardin-texto">
      <h2 id="jardin-titulo">Cada meta cumplida deja una flor</h2>
      <p className="entrada">La planta crece con tus pasos y florece al final. Mientras más largo el camino, más grande la flor.</p>
      <p className="menor">Le pones una foto y una nota, y meses después la tocas y vuelves a ese día. La foto se queda en tu teléfono. Tu jardín es gratis.</p>
    </div>
    <div className="jardin-muestra" data-jardin data-entra>
      <div className="recuerdos" aria-live="polite">
        {FLORES.map(([meta, dias, , dia, nota, foto], i) => (
          <figure key={meta} hidden={i !== 2}>
            {foto}
            <figcaption><strong>{meta}</strong><span>Lo lograste el {dia}, en {dias} pasos</span><q>{nota}</q></figcaption>
          </figure>
        ))}
      </div>
      <div className="flores" role="group" aria-label="Flores de muestra">
        {FLORES.map(([meta, dias, color], i) => (
          <button key={meta} type="button" aria-pressed={i === 2}>
            <Plant size={plantFor(dias)} flower={flowerFor(dias)} bloom={bloomOf(color)} width={58} /><span>{meta}</span>
          </button>
        ))}
      </div>
      <p className="menor centro">Toca una flor. Es un jardín de ejemplo.</p>
    </div>
  </section>
);
