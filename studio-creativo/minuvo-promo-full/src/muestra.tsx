/** La muestra: los cuadros 3D de blender/muestra.py, un titular a la vez y el sonido. */
import { Audio } from '@remotion/media';
import { AbsoluteFill, Composition, Img, registerRoot, staticFile, useCurrentFrame } from 'remotion';
import { C, Titulo, va } from './base';

/** [desde, hasta, titular]. Fuera de esos tramos no hay texto. */
const TITULOS = [[0.2, 2.95, 'La procrastinación empuja'], [3.75, 5.75, 'La pereza atrapa'], [6.15, 7.65, '¡Salta!'], [9.0, 11.6, 'De hoy a mañana'], [11.75, 14, 'Innegociable: se queda']] as const;
const Muestra = () => {
  const f = useCurrentFrame(), t = f / 60, ahora = TITULOS.find(([a, b]) => t >= a - 0.08 && t < b);
  return (
    <AbsoluteFill style={{ fontFamily: 'Gabarito', background: '#000' }}>
      <Img src={staticFile(`muestra/${String(Math.floor(f / 2)).padStart(3, '0')}.png`)} style={{ width: 1080, height: 1920 }} />
      {/* el corte de la pantalla del celular a la pila: un destello crema */}
      <AbsoluteFill style={{ background: '#FFF3DF', opacity: va(t, 8.2, 8.45) * (1 - va(t, 8.45, 8.75)) }} />
      {ahora && <AbsoluteFill style={{ opacity: 1 - va(t, ahora[1] - 0.15, ahora[1]) }}><Titulo t={t} tinta={C.tinta} frases={[[ahora[0], ahora[2]]]} /></AbsoluteFill>}
      <Audio src={staticFile('muestra/audio.wav')} />
    </AbsoluteFill>
  );
};
registerRoot(() => <Composition id="Muestra" component={Muestra} durationInFrames={840} fps={60} width={1080} height={1920} />);
