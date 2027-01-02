import dibujos from './dibujos.json';

/** Las mismas coordenadas de la app: el cuerpo va de x 18 a 82 y de y 46 a 101; el piso está en 106. */
const CUERPO = 'M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z';
const TINTA = '#16302A';
export type Premio = keyof typeof dibujos;
export type Animo = 'feliz' | 'triste' | 'fuerza' | 'paz' | 'wow' | 'guino';
export const TINTES = { brote: '#A9D9B4', cielo: '#9CC7E8', lila: '#C3B3E6', rosa: '#EDB1C3', durazno: '#F3BD98', miel: '#EBCB78' } as const;
const COLORES = { '--wear-coral': '#D8654F', '--wear-mustard': '#E3AE45', '--wear-navy': '#3F6189', '--wear-cream': '#F8EEDC', '--wear-straw': '#E6C883', '--wear-shade': '#B34C39', '--brote-leaf': '#4F9E70', '--brote-face': TINTA, '--control': '#6B7F75', '--bg': '#F8EEDC' } as Record<string, string>;

export interface Brote {
  /** Dónde pisa. */
  x: number; y: number;
  /** Ancho del cuerpo en píxeles. */
  w: number;
  animo?: Animo;
  /** Fase del paso; sin ella está quieto. */
  paso?: number;
  /** Altura del salto en píxeles. */
  salto?: number;
  sx?: number; sy?: number; giro?: number;
  /** Ángulo de cada brazo: 0 colgando, 150 arriba. */
  brazoI?: number; brazoD?: number;
  mira?: number;
  pone?: readonly Premio[];
  audifonos?: number;
  tinte?: string;
}

const Dibujo = ({ id, capa, dy = 0 }: { id: Premio; capa: 'art' | 'detras'; dy?: number }) => <g transform={dy ? `translate(0 ${dy})` : undefined} dangerouslySetInnerHTML={{ __html: dibujos[id][capa] }} />;

export const Brote2D = ({ x, y, w, animo = 'feliz', paso, salto = 0, sx = 1, sy = 1, giro = 0, brazoI = 12, brazoD = 12, mira = 0, pone = [], audifonos = 0, tinte = TINTES.brote, f }: Brote & { f: number }) => {
  const u = w / 64, anda = paso !== undefined, fase = paso ?? 0;
  const rebote = anda ? Math.abs(Math.sin(fase)) * 5 : Math.sin(f / 16) * 0.9;
  const estira = anda ? Math.cos(fase * 2) * 0.035 : Math.sin(f / 16) * 0.018;
  const parpadeo = f % 190 < 8 && animo !== 'paz' ? 0.12 : 1;
  const pie = (lado: 1 | -1) => { const a = fase + (lado === 1 ? 0 : Math.PI), alza = anda ? Math.max(0, Math.sin(a)) * 9 : 0, avanza = anda ? Math.cos(a) * 7 : 0; return <ellipse cx={50 + lado * 13 + avanza} cy={103.5 - alza - (salto > 20 ? 4 : 0)} rx="10" ry="5" fill="#4F9E70" stroke={TINTA} strokeWidth="2.4" />; };
  const brazo = (lado: 1 | -1, ang: number) => (
    <g transform={`translate(${50 + lado * 29} 78) rotate(${-lado * (ang + (anda ? Math.sin(fase) * 18 * lado : 0))})`}>
      <path d={`M0-4C${lado * 5} 1 ${lado * 7} 11 ${lado * 5} 17 ${lado * 2} 22 ${-lado * 5} 18 ${-lado * 5} 11Z`} fill={tinte} stroke={TINTA} strokeWidth="2.4" strokeLinejoin="round" />
    </g>
  );
  const ojo = (cx: number) => {
    if (animo === 'paz' || animo === 'guino' && cx > 50) return <path d={`M${cx - 6} 72q6 5.5 12 0`} fill="none" stroke={TINTA} strokeWidth="3.2" strokeLinecap="round" />;
    if (animo === 'fuerza') return <path d={cx < 50 ? `M${cx - 5} 68l9 4-9 4` : `M${cx + 5} 68l-9 4 9 4`} fill="none" stroke={TINTA} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />;
    const g = animo === 'wow' ? 1.14 : 1;
    return (
      <g transform={`translate(${cx} 72) scale(${g} ${g * parpadeo})`}>
        <ellipse rx="8" ry="9.6" fill="#fff" stroke={TINTA} strokeWidth="2.2" />
        <circle cx={mira * 2.6} cy={animo === 'triste' ? 2.6 : 1} r="5.2" fill={TINTA} />
        <circle cx={mira * 2.6 + 2} cy={animo === 'triste' ? 0.6 : -1.2} r="2" fill="#fff" />
        <circle cx={mira * 2.6 - 2} cy={animo === 'triste' ? 4.6 : 3} r="0.9" fill="#fff" />
        {animo === 'triste' && <path d={cx < 50 ? 'M-9-9.5L7-13' : 'M-7-13L9-9.5'} stroke={TINTA} strokeWidth="2.8" strokeLinecap="round" />}
      </g>
    );
  };
  const boca = { feliz: <g><path d="M41 84q9 13 18 0z" fill={TINTA} stroke={TINTA} strokeWidth="2.4" strokeLinejoin="round" /><path d="M45.500 90q4.500-3 9 0-4.500 4-9 0" fill="#E2705C" /></g>, wow: <ellipse cx="50" cy="88" rx="5.500" ry="7" fill={TINTA} />, triste: <path d="M43 90q7-6 14 0" fill="none" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />, fuerza: <path d="M43 87h14" stroke={TINTA} strokeWidth="3.4" strokeLinecap="round" />, paz: <path d="M45 85q5 4.500 10 0" fill="none" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />, guino: <path d="M42 83q8 10 16 0" fill="none" stroke={TINTA} strokeWidth="3" strokeLinecap="round" /> }[animo];
  const hoja = (lado: 1 | -1, ay: number, s: number) => <g transform={`translate(50 ${ay}) scale(${lado * s} ${s}) rotate(${(animo === 'triste' ? 44 : 0) + Math.sin(f / 13 + lado) * 5 - salto / 14})`}><path d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" fill="#4F9E70" stroke={TINTA} strokeWidth={2 / s} strokeLinejoin="round" /></g>;
  const planta = pone.includes('gold') ? -9 : pone.includes('laurel') || pone.includes('headband') ? -3 : 0;
  const alto = salto;
  return (
    <svg width={1} height={1} style={{ position: 'absolute', left: x, top: y, overflow: 'visible', ...COLORES }}>
      <ellipse cx="0" cy="6" rx={w * 0.55 * Math.max(0.4, 1 - alto / 900)} ry={w * 0.09} fill="#0A1F17" opacity={0.22 * Math.max(0.3, 1 - alto / 700)} />
      <g transform={`translate(0 ${-alto - rebote * u}) rotate(${giro} 0 ${-30 * u}) scale(${u * sx * (1 - estira)} ${u * sy * (1 + estira)}) translate(-50 -106)`}>
        {pone.map((id) => <Dibujo key={id} id={id} capa="detras" />)}
        {pie(-1)}{pie(1)}
        <g transform={`translate(0 ${planta})`}>
          <path d="M50 52V26" stroke="#4F9E70" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          {hoja(-1, 30, 1.05)}{hoja(1, 29, 1.05)}{hoja(1, 42, 0.7)}
          <g transform={`translate(50 ${19 + Math.sin(f / 11)}) rotate(${f * 0.5})`} fill="#E9A25F" stroke={TINTA} strokeWidth="1.4"><circle r="5" cy="-5.400" /><circle r="5" cx="5.200" cy="-1.600" /><circle r="5" cx="3.200" cy="4.400" /><circle r="5" cx="-3.200" cy="4.400" /><circle r="5" cx="-5.200" cy="-1.600" /><circle r="3.400" fill="#F8EEDC" /></g>
        </g>
        {brazo(-1, brazoI)}{brazo(1, brazoD)}
        <path d={CUERPO} fill={tinte} stroke={TINTA} strokeWidth="2.6" />
        <path d="M28 66C31 57 39 52 47 51" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity=".55" />
        <path d="M24 85C32 100 68 100 76 85 74 95 63 101 50 101S26 95 24 85Z" fill={TINTA} opacity=".08" />
        <ellipse cx="29" cy="84" rx="4.500" ry="2.800" fill="#E2705C" opacity=".45" /><ellipse cx="71" cy="84" rx="4.500" ry="2.800" fill="#E2705C" opacity=".45" />
        {ojo(38.5)}{ojo(61.5)}{boca}
        {pone.filter((id) => id !== 'mask').map((id) => <Dibujo key={id} id={id} capa="art" />)}
        {/* el antifaz va en la frente: no le tapa la cara */}
        {pone.includes('mask') && <g transform="translate(20 10) scale(.6)"><Dibujo id="mask" capa="art" /></g>}
        {audifonos > 0 && <g transform={`translate(0 ${(1 - audifonos) * -60})`} opacity={Math.min(1, audifonos * 2)}>
          <path d="M20 72C16 34 84 34 80 72" fill="none" stroke={TINTA} strokeWidth="8" strokeLinecap="round" />
          <path d="M20 72C16 34 84 34 80 72" fill="none" stroke="#D8654F" strokeWidth="4" strokeLinecap="round" />
          <rect x="11" y="63" width="15" height="25" rx="7.500" fill="#D8654F" stroke={TINTA} strokeWidth="2.400" /><rect x="74" y="63" width="15" height="25" rx="7.500" fill="#D8654F" stroke={TINTA} strokeWidth="2.400" />
        </g>}
      </g>
    </svg>
  );
};
/** Un premio suelto, con su propio encuadre. */
export const Suelto = ({ id, t }: { id: Premio; t: number }) => {
  const caja: Record<Premio, string> = { headband: '24 47 52 24', moon: '26 82 48 24', lantern: '82 72 32 32', laurel: '20 40 60 42', mask: '24 60 52 28', telescope: '82 72 36 32', gold: '28 24 44 36', wings: '-8 52 116 50', trophy: '82 72 34 32' };
  return <svg width={t} height={t} viewBox={caja[id]} preserveAspectRatio="xMidYMid meet" style={{ overflow: 'visible', ...COLORES }}><g dangerouslySetInnerHTML={{ __html: dibujos[id].detras + dibujos[id].art }} /></svg>;
};
