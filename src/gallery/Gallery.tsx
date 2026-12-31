import { useMemo, useState } from 'react';
import { APP_NAME, APP_TAGLINE } from '../config/brand.ts';
import { ACCESSORIES, AMBIENTS, addDays, consistency, planToday, sizeFor, TINTS, type Energy, type Habit, type ItemLog } from '../domain/index.ts';
import { applyAppearance, loadAppearance, saveAppearance, type Appearance } from '../ui/appearance.ts';
import { Brote } from '../ui/Brote.tsx';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { PiecesIcon, PlusIcon, SunIcon, TextIcon } from '../ui/icons.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { TabBar } from '../ui/TabBar.tsx';

/** Muestra de componentes y reglas. Solo en desarrollo: `npm run dev` y abrir /gallery.html. */

const TABS = [
  { id: 'piezas', label: 'Piezas', icon: <PiecesIcon /> },
  { id: 'reglas', label: 'Reglas', icon: <SunIcon /> },
  { id: 'aspecto', label: 'Aspecto', icon: <TextIcon /> },
] as const;
type TabId = (typeof TABS)[number]['id'];

const ENERGY: [Energy, string][] = [['low', 'Baja'], ['medium', 'Media'], ['high', 'Alta']];
const SAMPLE = [
  { id: '1', title: 'Entrenar 40 minutos', micro_action: 'Ponte los tenis y haz 5 sentadillas', energy_level: 'high' as const, position: 1 },
  { id: '2', title: 'Leer 15 minutos', micro_action: 'Lee una página', energy_level: 'medium' as const, position: 2 },
  { id: '3', title: 'Tomar un vaso de agua', micro_action: 'Da tres sorbos', energy_level: 'low' as const, position: 3 },
  { id: '4', title: 'Practicar francés 20 minutos', micro_action: 'Di tres palabras en voz alta', energy_level: 'medium' as const, position: 4 },
  { id: '5', title: 'Ordenar el escritorio', micro_action: 'Guarda tres cosas', energy_level: 'medium' as const, position: 5 },
  { id: '6', title: 'Escribir el informe', micro_action: 'Abre el documento y escribe una frase', energy_level: 'high' as const, position: 6 },
];

function Pieces() {
  const [done, setDone] = useState(false);
  const [name, setName] = useState('');
  const [tried, setTried] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [filter, setFilter] = useState(true);
  return (
    <>
      <section>
        <h2>Brote por etapas</h2>
        <div className="demo-line" style={{ alignItems: 'end' }}>
          {([0, 1, 2, 3, 4] as const).map((stage) => <Brote key={stage} stage={stage} mood="calm" bloom={false} size={84} />)}
          <Brote stage={2} mood="happy" bloom size={84} />
          <Brote stage={2} mood="rest" bloom={false} size={84} />
        </div>
      </section>
      <section>
        <h2>Brote crecido</h2>
        <div className="demo-line" style={{ alignItems: 'end' }}>
          {([0, 1, 2, 3] as const).map((grown) => <Brote key={grown} stage={4} mood="happy" bloom={false} size={110} look={{ tint: 'green', wearing: {}, grown }} />)}
          {([1, 2, 3] as const).map((grown) => <Brote key={grown} stage={2} mood="wilted" bloom={false} size={84} look={{ tint: 'lilac', wearing: {}, grown }} />)}
          {([1, 2, 3] as const).map((grown) => <Brote key={grown} stage={3} mood="happy" bloom size={84} look={{ tint: 'sky', wearing: {}, grown }} />)}
        </div>
        {([0, 1, 2, 3] as const).map((grown) => (
          <div key={grown} className="demo-line" style={{ alignItems: 'end' }}>
            {ACCESSORIES.map((a, i) => <Brote key={a.id} stage={2} mood="calm" bloom={false} still size={70} look={{ tint: TINTS[i % TINTS.length]!, wearing: { [a.slot]: a.id }, grown }} />)}
          </div>
        ))}
      </section>
      <section>
        <h2>Accesorios y colores</h2>
        <div className="demo-line" style={{ alignItems: 'end' }}>
          {ACCESSORIES.map((a, i) => (
            <Brote key={a.id} stage={(i % 5) as 0 | 1 | 2 | 3 | 4} mood={i % 3 === 1 ? 'happy' : 'calm'} bloom={i % 4 === 1} size={84}
              look={{ tint: TINTS[i % TINTS.length]!, wearing: { [a.slot]: a.id } }} />
          ))}
        </div>
      </section>
      <section>
        <h2>Botones</h2>
        <div className="demo-line">
          <Button kind="primary" onPress={() => setSheet(true)}>Abrir hoja</Button>
          <Button onPress={() => undefined}>Más tarde</Button>
          <Button kind="text" onPress={() => undefined}>Hoy descanso</Button>
          <Button kind="danger" onPress={() => undefined}>Quitar</Button>
          <Button pressed={filter} onPress={() => setFilter(!filter)}>Solo hoy</Button>
          <Button disabled onPress={() => undefined}>No disponible</Button>
          <Button icon={<PlusIcon />} label="Agregar" onPress={() => undefined} />
        </div>
      </section>
      <section>
        <h2>Filas</h2>
        <ul className="group">
          <Row title="Leer una página" note="Después de cepillarme" check={{ checked: done, onChange: setDone }} onOpen={() => setSheet(true)} />
          <Row title="Estudio" note="3 sistemas" onOpen={() => setSheet(true)} />
          <Row title="Fila que solo informa" />
        </ul>
      </section>
      <section>
        <h2>Campos</h2>
        <Field label="¿Qué quieres hacer?" placeholder="Leer 15 minutos" value={name} onChange={setName}
          hint="Después eliges su versión de dos minutos."
          {...(tried && !name.trim() ? { error: 'Escribe un nombre para guardarlo.' } : {})} />
        <Button kind="primary" wide onPress={() => setTried(true)}>Guardar</Button>
      </section>
      <Sheet open={sheet} title="Leer una página" onClose={() => setSheet(false)}>
        <p>La hoja es opaca. Se cierra con el botón, con Escape o al tocar fuera.</p>
        <Button kind="primary" wide onPress={() => { setDone(true); setSheet(false); }}>Marcar como hecha</Button>
      </Sheet>
    </>
  );
}

const TODAY = '2026-12-25';
const DEMO_HABIT: Pick<Habit, 'id' | 'history' | 'deleted_at'> = {
  id: 'h', deleted_at: null, history: [{ from: '2026-01-01', weekdays: [0, 1, 2, 3, 4, 5, 6], paused: false }],
};
const demoLogs = (missed: number): ItemLog[] =>
  Array.from({ length: 30 }, (_, i) => i).filter((i) => i === 0 || i > missed).map((i) => ({
    id: String(i), user_id: '', created_at: '', updated_at: '', deleted_at: null, rev: 0,
    item_id: 'h', local_date: addDays(TODAY, -i), level: 'micro', value: null,
  }));

function Rules() {
  const [energy, setEnergy] = useState<Energy>('low');
  const [done, setDone] = useState<string[]>([]);
  const [missed, setMissed] = useState(1);
  const plan = planToday(SAMPLE.filter((s) => !done.includes(s.id)), energy);
  const visible = plan.now ? [plan.now, ...plan.next] : [];
  const c = useMemo(() => consistency([DEMO_HABIT], demoLogs(missed), new Set(), TODAY), [missed]);
  return (
    <>
      <section>
        <h2>¿Cómo andas de energía?</h2>
        <div className="demo-line" role="group" aria-label="Energía de hoy">
          {ENERGY.map(([id, label]) => (
            <Button key={id} pressed={energy === id} onPress={() => setEnergy(id)}>{label}</Button>
          ))}
        </div>
        {visible.length > 0 ? (
          <ul className="group">
            {visible.map((s) => {
              const micro = sizeFor(s, energy) === 'micro';
              return (
                <Row key={s.id} title={micro ? s.micro_action : s.title} {...(micro ? { note: s.title } : {})}
                  check={{ checked: false, onChange: () => setDone([...done, s.id]) }} />
              );
            })}
          </ul>
        ) : <p>Listo por hoy.</p>}
        <div className="demo-between">
          <p className="note">{plan.folded.length === 0 ? 'Nada más pendiente' : `${plan.folded.length} más, sin mostrar`}</p>
          <Button kind="text" disabled={done.length === 0} onPress={() => setDone(done.slice(0, -1))}>Deshacer</Button>
        </div>
      </section>
      <section>
        <h2>Constancia de 30 días</h2>
        <p className="demo-figure">{Math.round((c.ratio ?? 0) * 100)} %</p>
        <p>{missed === 0 ? 'Sin días fallados.' : missed === 1 ? 'Con un día fallado, la constancia baja poco.' : `Con ${missed} días fallados, no vuelve a cero.`}</p>
        <div className="demo-line">
          <Button disabled={missed === 0} onPress={() => setMissed(missed - 1)}>Un fallo menos</Button>
          <Button disabled={missed === 10} onPress={() => setMissed(missed + 1)}>Un fallo más</Button>
        </div>
      </section>
    </>
  );
}



function Look({ look, onChange }: { look: Appearance; onChange: (next: Appearance) => void }) {
  return (
    <>
      <section>
        <h2>Tema</h2>
        <div className="demo-line" role="group" aria-label="Tema">
          {AMBIENTS.map((id) => (
            <Button key={id} pressed={look.ambient === id} onPress={() => onChange({ ...look, ambient: id })}>{id}</Button>
          ))}
        </div>
      </section>
      <section>
        <h2>Modo legible</h2>
        <ul className="group">
          <Row title="Usar modo legible" note="Quita la transparencia y refuerza el texto secundario"
            check={{ checked: look.readable, onChange: (readable) => onChange({ ...look, readable }) }} />
        </ul>
      </section>
      <section>
        <h2>Tamaños de texto</h2>
        <p style={{ fontSize: 'var(--text-title)', fontWeight: 700, lineHeight: 1.2 }}>Título de pantalla</p>
        <p style={{ fontSize: 'var(--text-head)', fontWeight: 700 }}>Título de sección</p>
        <p>Texto normal. En iPhone sigue el tamaño elegido en Ajustes.</p>
        <p className="note">Texto secundario, para aclarar sin competir.</p>
      </section>
      <section>
        <h2>Colores</h2>
        <ul className="group demo-colors">
          {['bg', 'surface', 'press', 'ink', 'ink-2', 'accent', 'danger', 'line', 'control'].map((t) => (
            <li key={t}><i style={{ background: `var(--${t})` }} />{t}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function Gallery() {
  const [tab, setTab] = useState<TabId>('piezas');
  const [look, setLook] = useState(loadAppearance);
  const change = (next: Appearance) => { setLook(next); applyAppearance(next); saveAppearance(next); };
  return (
    <>
      <header className="demo-top bar">
        <h1>{APP_NAME}</h1>
        <p className="note">{APP_TAGLINE}</p>
      </header>
      <main className="demo">
        {tab === 'piezas' && <Pieces />}
        {tab === 'reglas' && <Rules />}
        {tab === 'aspecto' && <Look look={look} onChange={change} />}
      </main>
      <TabBar tabs={TABS} current={tab} onChange={(id) => { setTab(id); window.scrollTo(0, 0); }} />
    </>
  );
}

