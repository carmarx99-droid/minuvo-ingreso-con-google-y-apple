import { use, useState, type CSSProperties } from 'react';
import { clock } from '../data/store.ts';
import { isIn, isLost, isParty, TINTS, type Member, type Room } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Brote } from './Brote.tsx';
import { OwnLook } from './ownLook.ts';
import { Plant } from './Plant.tsx';

const t = es.group;
/** Lo que dura una respiración; todas empiezan en el mismo múltiplo de la hora de la sala. */
const CYCLE = 8000;
const SIZE = [96, 96, 96, 84, 72, 62, 56] as const;

const moodOf = (m: Member) => (m.state === 'out' ? 'wilted' : m.state === 'done' ? 'happy' : m.state === 'here' ? 'rest' : 'calm');

/** Las plantas de la sala, unidas por una raíz que se ilumina cuando las dos siguen en el enfoque. `offset`: lo que separa este reloj del de la sala. */
export function Linked({ room, offset, move, pets }: { room: Room; offset: number; move: number | null; /** Falso en «Solo texto»: plantas en vez de mascotas. */ pets: boolean }) {
  const [at] = useState(() => `${-Math.round((Date.parse(clock.now()) + offset) % CYCLE)}ms`);
  const own = use(OwnLook).name;
  const { members } = room;
  const n = members.length;
  const party = isParty(room);
  return (
    <ul className="linked" aria-label={t.plants} style={{ '--n': n, '--at': at } as CSSProperties}>
      {n > 1 && (
        <svg className="linked-roots" viewBox={`0 0 ${n * 100} 30`} preserveAspectRatio="none" aria-hidden="true">
          {members.slice(1).map((m, i) => {
            const x = i * 100 + 50;
            const root = `M${x} 4C${x + 22} 34 ${x + 38} 2 ${x + 50} 16S${x + 78} 34 ${x + 100} 4`;
            return (
              <g key={m.seat}>
                <path d={root} />
                <path d={root} className="linked-light" data-on={(isIn(room, m) && isIn(room, members[i]!)) || undefined} />
              </g>
            );
          })}
        </svg>
      )}
      {members.map((m) => (
        <li key={m.seat} className="linked-seat" data-state={m.state} data-lost={isLost(m) || undefined}>
          <div className="linked-pet">
            {pets ? <Brote stage={2} mood={moodOf(m)} bloom={m.state === 'done'} {...(m.me ? {} : { look: { tint: TINTS[(m.seat - 1) % TINTS.length]!, wearing: {} } })} size={SIZE[n] ?? 56} cheer={party ? 1 : 0} move={m.state === 'out' ? null : move} />
              : <Plant size={2} bloom={m.seat % 5} dry={m.state === 'out'} width={40} />}
          </div>
          <strong>{m.me ? (pets && own ? t.mine(own) : t.me) : m.name}</strong>
          <span>{isLost(m) ? t.quiet : t.states[m.state]}</span>
        </li>
      ))}
    </ul>
  );
}
