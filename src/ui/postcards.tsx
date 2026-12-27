import type { ReactNode } from 'react';
import type { PostcardId } from '../domain/index.ts';

/**
 * Las doce postales, en 300 × 200. Son ilustraciones: sus colores viven aquí y no cambian con el tema.
 * El nombre y la frase están en `es.ts`.
 */
const stars = (...at: [x: number, y: number, r?: number][]) => at.map(([x, y, r = 1.6], i) => <circle key={i} cx={x} cy={y} r={r} fill="#F8EEDC" />);
const pine = (x: number, y: number, h: number, fill: string) => (
  <path key={x} d={`M${x} ${y - h}l${h * 0.2} ${h * 0.36}h-${h * 0.09}l${h * 0.19} ${h * 0.34}h-${h * 0.1}l${h * 0.2} ${h * 0.3}h-${h * 0.8}l${h * 0.2}-${h * 0.3}h-${h * 0.1}l${h * 0.19}-${h * 0.34}h-${h * 0.09}Z`} fill={fill} />
);
const flower = (x: number, y: number, r: number, fill: string, heart = '#F8EEDC') => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill={fill}>
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} r={r * 0.62} cy={-r * 0.68} transform={`rotate(${a})`} />)}
    <circle r={r * 0.42} fill={heart} />
  </g>
);

const ART: Record<PostcardId, ReactNode> = {
  lighthouse: (
    <>
      <rect width="300" height="200" fill="#2E3A5F" />
      {stars([34, 26], [92, 18, 1.2], [128, 44], [266, 24], [284, 62, 1.2], [58, 66, 1.2])}
      <path d="M0 112q80-14 150-4t150-6v50H0Z" fill="#6B5B86" />
      <path d="M0 130q90-8 160 0t140-4v26H0Z" fill="#D08D78" />
      <path d="M0 148h300v52H0Z" fill="#2A4C6B" />
      <path d="M20 164h44M84 176h60M30 188h36M132 160h30" stroke="#4E7593" strokeWidth="3" strokeLinecap="round" />
      <path d="M224 66 0 26v78Z" fill="#5A5F8C" />
      <path d="M224 66 0 46v38Z" fill="#7C7C9E" />
      <path d="M160 200q10-38 44-46 52-8 96 22v24Z" fill="#1E2942" />
      <path d="m209 156 6-78h18l6 78Z" fill="#F6ECD9" />
      <path d="m212.700 108 .8-11h21l.8 11ZM210.900 132l.9-12h24.400l.9 12Z" fill="#D8654F" />
      <path d="M208 74h32v5h-32Z" fill="#1E2942" />
      <path d="M215 58h18v16h-18Z" fill="#F7C85C" />
      <path d="m212 58 12-12 12 12Z" fill="#D8654F" />
    </>
  ),
  mountain: (
    <>
      <rect width="300" height="200" fill="#C5DCEB" />
      <circle cx="240" cy="46" r="20" fill="#F6D88A" />
      <path d="M130 170 214 70l96 100Z" fill="#9FB6D2" />
      <path d="m214 70-19 22.600 10-2 8 9 9-8 9 7 5-6Z" fill="#F4F8FB" />
      <path d="M14 176 128 38l114 138Z" fill="#66769D" />
      <path d="m128 38-30 36.300 13-3 10 12 11-10 11 10 8-12 9 4.300Z" fill="#F4F8FB" />
      <path d="M92 178q46-16 20-38t14-36" fill="none" stroke="#F6ECD9" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" />
      <path d="M0 160q70-20 150-2t150-10v52H0Z" fill="#5E9A74" />
      <path d="M0 182q90-14 170 0t130-8v26H0Z" fill="#3F7A58" />
      {[[26, 178, 34], [48, 184, 26], [262, 176, 36], [284, 182, 26]].map(([x, y, h]) => pine(x!, y!, h!, '#2F6148'))}
    </>
  ),
  desert: (
    <>
      <rect width="300" height="200" fill="#F5BE93" />
      <circle cx="78" cy="58" r="26" fill="#FBE6BD" />
      <path d="M0 124q66-30 140-6t160-20v102H0Z" fill="#E59C6C" />
      <path d="M0 156q90-28 170-2t130-8v54H0Z" fill="#CF7C50" />
      <path d="M0 184q100-16 190-2t110-4v22H0Z" fill="#B9683F" />
      <g fill="none" stroke="#3F7D58" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round">
        <path d="M206 166V84M206 136h-26v-24M206 122h27V98" />
      </g>
      <path d="M206 92v66M180 116v10M233 102v10" stroke="#5E9A74" strokeWidth="2.400" strokeLinecap="round" />
      {flower(206, 72, 9, '#E48BA6')}{flower(180, 100, 7, '#F6D88A')}{flower(233, 86, 7, '#D8654F')}
      <path d="M58 168q8-10 16 0ZM116 180q6-8 12 0Z" fill="#B9683F" />
    </>
  ),
  lake: (
    <>
      <rect width="300" height="200" fill="#474B82" />
      {stars([30, 30], [70, 52, 1.2], [250, 28], [276, 58, 1.2], [214, 44, 1.2])}
      <circle cx="140" cy="66" r="27" fill="#F8DCAB" />
      <path d="M0 116q50-44 104-10 40-30 86 4 50-34 110 2v20H0Z" fill="#33366A" />
      <path d="M0 118h300v82H0Z" fill="#6D80BA" />
      <path d="M122 130h36M112 142h56M126 154h30M134 166h14" stroke="#F8DCAB" strokeWidth="4" strokeLinecap="round" opacity=".85" />
      <g fill="none" stroke="#C9D3EE" strokeWidth="2.200">
        <ellipse cx="222" cy="152" rx="9" ry="3" /><ellipse cx="222" cy="152" rx="22" ry="7" opacity=".75" /><ellipse cx="222" cy="152" rx="37" ry="12" opacity=".45" />
      </g>
      <path d="M0 176q50-16 104 2t70 22H0Z" fill="#262B52" />
      <path d="M28 182q-2-30 4-44M42 184q-1-20 5-32M54 184q2-24 10-34" fill="none" stroke="#262B52" strokeWidth="3.400" strokeLinecap="round" />
      <path d="M32 138v-14M47 152v-11M64 150v-12" stroke="#8C6A5E" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  forest: (
    <>
      <rect width="300" height="200" fill="#E3EDD9" />
      <circle cx="214" cy="66" r="24" fill="#F7DC97" />
      <path d="M0 122q80-22 150-6t150-10v94H0Z" fill="#BBD6BB" />
      {[18, 52, 88, 126, 168, 246, 282].map((x, i) => pine(x, 144, 62 + (i % 3) * 10, '#9CC3A5'))}
      <path d="M0 144q90-12 160 0t140-6v62H0Z" fill="#7BAE8B" />
      {[34, 106, 262].map((x, i) => pine(x, 172, 92 + i * 8, '#4F8C69'))}
      <path d="M0 170q80-12 160 2t140-6v34H0Z" fill="#3F7A58" />
      {[4, 70, 296].map((x, i) => pine(x, 202, 112 - i * 6, '#2F6148'))}
      <path d="M150 200q16-14 10-26t14-22" fill="none" stroke="#E3EDD9" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  volcano: (
    <>
      <rect width="300" height="200" fill="#A9D8D6" />
      <g fill="#F4F8FB"><circle cx="150" cy="44" r="13" /><circle cx="168" cy="30" r="17" /><circle cx="192" cy="24" r="12" /><circle cx="154" cy="60" r="8" /></g>
      <path d="M0 138h300v62H0Z" fill="#3F8C97" />
      <path d="M22 156h30M246 150h34M250 176h28M14 182h40" stroke="#6FB3BA" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 172q98-40 196 0-30 16-98 16t-98-16Z" fill="#F0D9A6" />
      <path d="M72 162q78-26 156 0-30 12-78 12t-78-12Z" fill="#6FA97E" />
      <path d="M88 160q30-34 46-88h32q16 54 46 88-60 14-124 0Z" fill="#6B5566" />
      <path d="M134 72h32q3 10 6 19l-9 7-8-8-9 13-9-11-9 4q4-12 6-24Z" fill="#E2694F" />
      <g fill="none" stroke="#33263A" strokeWidth="3.400" strokeLinecap="round"><path d="M132 124q4 4 8 0M160 124q4 4 8 0M143 135q7 6 14 0" /></g>
      <path d="M96 164q-4-24-2-34M94 130q-12-6-20 2 12-2 20-2 2-12 14-14-8 6-14 14 12-2 16 6-8-6-16-6Z" fill="#3F7A58" stroke="#3F7A58" strokeWidth="2.600" strokeLinejoin="round" />
    </>
  ),
  aurora: (
    <>
      <rect width="300" height="200" fill="#121D3C" />
      {stars([24, 20], [70, 34, 1.2], [122, 14], [186, 22, 1.2], [238, 12], [282, 40], [268, 84, 1.2], [20, 84, 1.2])}
      <path d="M-10 74q50-56 104-22t100-14 116-16v34q-60-10-108 16t-104 14-108 24Z" fill="#5FC7A0" opacity=".85" />
      <path d="M-10 104q54-40 110-14t104-14 106-10v24q-54-8-104 12t-104 10-112 18Z" fill="#7FB9E0" opacity=".7" />
      <path d="M-10 128q60-26 116-8t110-14 94-4v14q-50-4-100 12t-108 8-112 12Z" fill="#A893DC" opacity=".6" />
      <path d="M0 154q70-30 140-8t160-16v70H0Z" fill="#8FA5C6" />
      <path d="M0 176q90-22 170-4t130-10v38H0Z" fill="#DDE7F2" />
      <path d="m196 178 26-36 26 36Z" fill="#D8654F" /><path d="m215 178 7-20 7 20Z" fill="#F7C85C" />
      {[[40, 176, 34], [62, 182, 26], [92, 178, 20]].map(([x, y, h]) => pine(x!, y!, h!, '#2B4A5E'))}
    </>
  ),
  waterfall: (
    <>
      <rect width="300" height="200" fill="#D5EAE4" />
      <path d="M0 74q60-24 122-10h60q60-16 118 6v130H0Z" fill="#86B79A" />
      <path d="M0 62q50-16 114 2l6 100H0ZM300 56q-60-14-116 10l-6 100h122Z" fill="#4F7F66" />
      <path d="M0 104q56-12 100 4M300 98q-60-10-106 10M0 136q50-8 104 4M300 132q-60-6-112 8" fill="none" stroke="#3F6B54" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 64h76q-6 50 0 104h-76q6-54 0-104Z" fill="#EDF7FB" />
      <path d="M126 70q4 46 0 92M143 68q-3 50 0 96M159 68q3 50 0 96M175 70q-4 46 0 92" fill="none" stroke="#A9D3E6" strokeWidth="4.600" strokeLinecap="round" />
      <path d="M0 168q80-16 150-6t150-2v40H0Z" fill="#4F9DBB" />
      <g fill="#F4F8FB"><ellipse cx="118" cy="168" rx="20" ry="8" /><ellipse cx="150" cy="172" rx="26" ry="9" /><ellipse cx="184" cy="168" rx="20" ry="8" /></g>
      <path d="M40 184h40M214 186h50" stroke="#86C1D6" strokeWidth="3" strokeLinecap="round" />
      {[[22, 64, 40], [52, 62, 30], [256, 58, 42], [284, 60, 30]].map(([x, y, h]) => pine(x!, y!, h!, '#2F6148'))}
    </>
  ),
  city: (
    <>
      <rect width="300" height="200" fill="#34335C" />
      {stars([26, 24], [74, 40, 1.2], [168, 18], [206, 36, 1.2], [118, 22, 1.2])}
      <path d="M258 26a19 19 0 1 0 14 30 22 22 0 0 1-14-30Z" fill="#F8DCAB" />
      <path d="M0 116h26V88h30v22h24V72h34v36h30V84h28v30h30V78h36v28h26V92h36v108H0Z" fill="#4A4878" />
      <path d="M14 200v-86h46v86ZM70 200V92l24-16 24 16v108ZM130 200v-78h42v78ZM182 200V96h50v104ZM242 200v-72h44v72Z" fill="#211F42" />
      <g fill="#F7C85C">
        {[[24, 126], [42, 144], [80, 106], [99, 124], [80, 144], [141, 134], [194, 108], [212, 128], [254, 142]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="9" height="11" rx="1.500" />)}
      </g>
      <path d="M0 186q80-14 150-4t150-4v22H0Z" fill="#15142E" />
    </>
  ),
  beach: (
    <>
      <rect width="300" height="200" fill="#C6E6EF" />
      <circle cx="66" cy="52" r="20" fill="#F7DC97" />
      <path d="M0 98h300v60H0Z" fill="#4FA9BE" />
      <path d="M24 112h40M96 120h54M176 110h34" stroke="#8CCBD8" strokeWidth="3.400" strokeLinecap="round" />
      <path d="M0 146q40-12 76 0t76 0 76 0 72-2v56H0Z" fill="#F4F8FB" />
      <path d="M0 154q40-12 76 0t76 0 76 0 72-2v48H0Z" fill="#F0D9A6" />
      <path d="M244 184q8-54-12-106" fill="none" stroke="#8C6A4E" strokeWidth="8" strokeLinecap="round" />
      <path d="M232 80q-42-20-62 12 34-10 62-12-30 10-36 40 20-26 36-40 4-34 44-28-30 8-44 28 36-6 48 24-24-20-48-24Z" fill="#3F7A58" stroke="#3F7A58" strokeWidth="3" strokeLinejoin="round" />
      <g transform="rotate(-24 104 176)">
        <path d="M78 166h40q8 0 12 5h12v10h-12q-4 5-12 5H78q-5 0-5-5v-10q0-5 5-5Z" fill="#8FC8B4" /><path d="M84 171h28v10H84Z" fill="#F8EEDC" /><path d="M142 170h7v12h-7Z" fill="#B98A5E" />
      </g>
    </>
  ),
  moon: (
    <>
      <rect width="300" height="200" fill="#1C1B3B" />
      {stars([24, 30], [62, 70], [98, 22, 1.2], [140, 56], [176, 24, 1.2], [280, 24], [38, 112, 1.2], [272, 110, 1.2])}
      <circle cx="222" cy="66" r="33" fill="#5FA7D8" />
      <path d="M200 44q14-10 24-4 2 10-10 12-2 10-14 8-6-8 0-16ZM226 74q16-8 27 0-4 14-18 18-12-6-9-18Z" fill="#6FB98A" />
      <path d="M0 146q80-34 160-14t140-6v74H0Z" fill="#C5C0DD" />
      <g fill="#A39DC4"><ellipse cx="62" cy="160" rx="24" ry="7" /><ellipse cx="236" cy="156" rx="20" ry="6" /><ellipse cx="180" cy="184" rx="32" ry="8" /><ellipse cx="22" cy="188" rx="16" ry="5" /></g>
      <path d="M118 158v-52" stroke="#F8EEDC" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M118 106h38l-7 11 7 11h-38Z" fill="#D8654F" /><path d="M126 121q2-9 13-9-1 9-13 9Z" fill="#F8EEDC" />
    </>
  ),
  garden: (
    <>
      <rect width="300" height="200" fill="#F7DCCF" />
      <circle cx="248" cy="48" r="22" fill="#FBEBCB" />
      <path d="M0 126q80-18 150-6t150-8v88H0Z" fill="#A9CFA6" />
      <g fill="#F8F1E4">{[8, 40, 72, 104, 136, 168, 200, 232, 264].map((x) => <path key={x} d={`M${x} 172v-50l11-10 11 10v50Z`} />)}<path d="M0 132h300v8H0ZM0 154h300v8H0Z" /></g>
      <path d="M0 168q80-12 160 0t140-4v36H0Z" fill="#5E9A74" />
      <g stroke="#3F7A58" strokeWidth="4.600" strokeLinecap="round">{[[48, 96], [98, 76], [150, 100], [204, 82], [252, 104]].map(([x, y]) => <path key={x} d={`M${x} 188V${y}`} />)}</g>
      <g fill="#3F7A58">{[[48, 146, 1], [98, 128, -1], [98, 152, 1], [150, 150, -1], [204, 134, 1], [252, 152, -1]].map(([x, y, s]) => <path key={`${x}-${y}`} d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" transform={`translate(${x} ${y}) scale(${s} 1)`} />)}</g>
      {flower(48, 92, 14, '#E3AE45')}{flower(98, 72, 17, '#D8654F')}{flower(150, 96, 13, '#A893DC')}{flower(204, 78, 17, '#E48BA6')}{flower(252, 100, 13, '#F6D88A', '#8C6A4E')}
      <g transform="translate(150 48) rotate(-14)"><path d="M0 0q-16-16-20-2 0 12 20 8 20 4 20-8-4-14-20 2Z" fill="#7FB9E0" /><path d="M0-3v14" stroke="#33263A" strokeWidth="2.600" strokeLinecap="round" /></g>
    </>
  ),
};

/** Decorativa: el nombre va siempre en texto junto a ella. */
export const PostcardArt = ({ id }: { id: PostcardId }) => (
  <svg className="postcard" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{ART[id]}</svg>
);
