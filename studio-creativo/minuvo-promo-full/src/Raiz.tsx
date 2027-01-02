import { Audio } from '@remotion/media';
import { AbsoluteFill, Composition, Sequence, staticFile } from 'remotion';
import { DURA, ESCENAS, FPS, Subtitulos } from './base';
import { Ademas, Brotes, Cierre, Conecta, Crecer, Enfoque, Estricto, Gancho, Minimo, Pila, Planes, Progreso, Salas } from './escenas';

const QUE: Record<string, React.FC> = { gancho: Gancho, brote: Brotes, pila: Pila, minimo: Minimo, enfoque: Enfoque, salas: Salas, crecer: Crecer, progreso: Progreso, estricto: Estricto, ademas: Ademas, conecta: Conecta, planes: Planes, cierre: Cierre };
/** Cada escena sigue 16 cuadros debajo de la que la tapa. */
const Promo = () => (
  <AbsoluteFill style={{ background: '#12201A' }}>
    {ESCENAS.map((e) => { const Q = QUE[e.id]!; return <Sequence key={e.id} name={e.id} from={Math.round(e.desde * FPS)} durationInFrames={Math.round(e.dura * FPS) + (e.id === 'cierre' ? 0 : 16)}><Q /></Sequence>; })}
    {ESCENAS.map((e) => <Sequence key={e.id} name={`texto ${e.id}`} from={Math.round(e.desde * FPS)} durationInFrames={Math.round(e.dura * FPS)}><Subtitulos id={e.id} /></Sequence>)}
    <Audio src={staticFile('audio/maestra.wav')} />
  </AbsoluteFill>
);
export const Raiz = () => <Composition id="MinuvoPromo" component={Promo} durationInFrames={DURA} fps={FPS} width={1080} height={1920} />;
