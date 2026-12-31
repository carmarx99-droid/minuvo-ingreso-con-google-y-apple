import { APP_NAME, APP_TAGLINE } from '../src/config/brand.ts';
import { LAUNCH } from '../src/config/launch.ts';
import { LIBRARY } from '../src/content/library.ts';
import { BUILT, FREE, flowerFor, TABS, usd, type CompanionLook, type Tint } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { bloomOf, plantFor } from '../src/screens/grow/Trail.tsx';
import { Brote } from '../src/ui/Brote.tsx';
import { BoltIcon, CalendarIcon, CardsIcon, CheckIcon, PlugIcon, ShieldIcon } from '../src/ui/icons.tsx';
import { Plant } from '../src/ui/Plant.tsx';
import { DATOS, GARANTIA_DIAS } from './datos.ts';
import { Jardin } from './jardin.tsx';
import { Cabecera, Empezar, Ir, Pie } from './partes.tsx';
import { Pila } from './pila.tsx';
import { cuentas } from './precios.ts';

const $ = cuentas();
/** Las mismas ideas y versiones cortas que trae la app. */
const DEMO = ['Entrenar', 'Leer 10 páginas', 'Ordenar 10 minutos', 'Dibujar']
  .map((title) => LIBRARY.flatMap((a) => a.ideas).find((i) => i.title === title)!);
const ETAPAS = [0, 1, 2, 3, 4] as const;

const MOMENTOS: [foto: string, alt: string, plan: 'Gratis' | 'Plus', titulo: string, texto: string][] = [
  ['hoy', 'La pantalla Hoy con una acción, «Caminar», los botones Hecho, Solo 2 min, Otra y Hoy descanso, y la pila de energía cargada, en verde', 'Gratis', 'Una sola cosa a la vez', 'Ya sabes por dónde empezar.'],
  ['enfoque', 'La pantalla Enfoque: 25 minutos, la planta junto a la mascota, los botones «Modo caja / Boca abajo» y «En grupo», la duración, los sonidos y Empezar', 'Gratis', 'Concentrarte acompañado', 'Con sonido de lluvia y una planta que crece.'],
  ['progreso', 'El año en píxeles: un cuadro por día, más intenso cuando el ánimo fue mejor', 'Plus', 'Tu año en colores', 'También los días difíciles.'],
];
/** La sala de muestra: las mismas plantas unidas que se ven en la app. */
const SALA: [nombre: string, color: Tint, puesto: CompanionLook['wearing']][] = [['Menta', 'green', { face: 'glasses' }], ['Helecho', 'sky', { head: 'beanie' }], ['Tú', 'lilac', { neck: 'bowtie' }]];
const color = (n: number) => ({ background: `var(--year-${n})` });
/** Lo más deseable de Plus, con su dibujo y sin contar funciones: un «14 y 16» se lee como si Plus sumara dos. */
const DESEO: [titulo: string, dibujo: React.ReactNode][] = [
  ['Salas con tus amigos', SALA.map(([n, tint, wearing]) => <Brote key={n} stage={2} mood="happy" bloom={false} look={{ tint, wearing }} size={40} />)],
  ['Varias metas a la vez', ([[7, 'peach'], [30, 'sky'], [14, 'rose']] as const).map(([dias, c]) => <Plant key={c} size={plantFor(dias)} flower={flowerFor(dias)} bloom={bloomOf(c)} width={26} />)],
  ['Tu año en colores', <span key="a" className="anio">{Array.from({ length: 36 }, (_, i) => <i key={i} style={color([2, 4, 1, 3, 5, 0, 4, 3, 2, 5, 1][(i * 7) % 11]!)} />)}</span>],
  ['Rutinas guiadas', <span key="r" className="rutina">{[5, 4, 1].map((n) => <i key={n} style={color(n)} />)}</span>],
  ['Modo Estricto: 30, 60 o 90 días', <span key="e" className="reto">{Array.from({ length: 14 }, (_, i) => <i key={i} data-lleno={i < 9 && i !== 4 || undefined} data-no={i === 4 || undefined} />)}</span>],
  ['Calendario, Siri, Notion y Anki', [CalendarIcon, BoltIcon, PlugIcon, CardsIcon].map((I, i) => <I key={i} />)],
];
const PARA_EMPEZAR = ['Hábitos y tareas, sin límite', 'Con su versión de dos minutos', 'Temporizador con lluvia, olas o río', 'Una meta a la vez, y tu jardín'];
const PREGUNTAS: [string, React.ReactNode][] = [
  ['¿Quién ve lo que escribo?', <>Lo que escribes es tuyo. Sin cuenta, no sale de tu teléfono. No hay anuncios ni rastreadores, y lo borras cuando quieras. <a href="privacidad.html">Cómo cuidamos tus datos</a></>],
  ['¿Está en las tiendas de apps?', `En la App Store y en Google Play, todavía no. ${APP_NAME} se instala desde el navegador. En iPhone: Safari, Compartir, Agregar a inicio. En Android, Chrome te ofrece instalarla. Queda con su ícono y abre sin internet.`],
  ['¿Cómo se abre Plus al pagar?', 'Solo: entras a la app con el correo de tu compra, con Google o con un código. Si pagaste con otro correo, lo unes en Más, Plus.'],
  ['¿Cómo cancelo? ¿Pierdo lo mío?', 'Desde tus compras en Hotmart, cuando quieras. No hay más cobros y Plus sigue abierto hasta el final de lo que ya pagaste. Después se esconde con lo que guardaste y vuelve si regresas. Lo gratis sigue igual.'],
  ['¿Me manda recordatorios?', 'No envía notificaciones. Si quieres, desde la app pones un aviso diario en el calendario de tu teléfono.'],
  ['¿Y si cambio de teléfono?', 'Con una cuenta gratis, lo tuyo aparece en el nuevo; el ánimo, la energía y las notas, solo si lo autorizas. Las fotos de tu jardín pasan con la copia de seguridad.'],
];

export function Venta() {
  const primera = DEMO[0]!;
  return (
    <>
      <Cabecera />
      <div className="campo cielo">
        <main className="portada ancho">
          <div className="portada-texto">
            <h1>Para los días sin ganas, {'2\u00a0minutos'} bastan</h1>
            <p className="entrada">La app de hábitos donde lo pequeño cuenta y un mal día no borra nada.</p>
            <div className="acciones">
              <Empezar />
              <a className="ir" data-tipo="linea" href="#precios">Ver precios</a>
            </div>
            <p className="menor">Sin tarjeta ni anuncios. <span data-plus>Plus cuesta {$.anio} al año.</span> En iPhone y Android, desde el navegador.</p>
          </div>
          <section className="demo" aria-labelledby="demo-titulo" data-etapa="0">
            <div className="demo-brote" aria-hidden="true">
              <Invernadero />
              {ETAPAS.map((e) => <Brote key={e} stage={e} mood={e === 0 ? 'calm' : 'happy'} bloom={e === 4} size={210} />)}
            </div>
            <div className="tarjeta">
              <h2 id="demo-titulo">¿Qué llevas días posponiendo?</h2>
              <div className="fichas">
                {DEMO.map((i, n) => <button key={i.title} type="button" aria-pressed={n === 0} data-corta={i.micro}>{i.title}</button>)}
              </div>
              <p className="corta" aria-live="polite"><span>Hoy basta con esto:</span> <strong>{primera.micro}</strong></p>
              <button type="button" className="ir" data-tipo="campo" data-hecho>Ya lo hice</button>
            </div>
          </section>
        </main>
      </div>

      <section className="ancho seccion malos" aria-labelledby="malos">
        <div>
          <h2 id="malos">Hecha para cuando el día sale mal</h2>
          <p>Nada vuelve a cero. Bajas la pila y el día se acomoda a ti. Pruébala.</p>
        </div>
        <Pila />
      </section>

      <section className="seccion" id="un-dia" aria-labelledby="dia-titulo">
        <div className="ancho">
          <h2 id="dia-titulo">Abres, haces una cosa y ya</h2>
          <ol className="momentos" tabIndex={0} aria-labelledby="dia-titulo">
            {MOMENTOS.map(([foto, alt, plan, titulo, texto], i) => (
              <li key={foto} data-entra data-bloque={(['menta', 'cielo', 'miel'] as const)[i]}>
                <span className="sello" data-plan={plan}>{plan}</span>
                <div><h3>{titulo}</h3><p>{texto}</p></div>
                <picture>
                  <source srcSet={`img/${foto}-dark.webp`} media="(prefers-color-scheme: dark)" />
                  <img src={`img/${foto}-light.webp`} alt={alt} width="624" height="1248" loading="lazy" />
                </picture>
              </li>
            ))}
          </ol>
          <p className="menor centro">Pantallas reales de la app con datos de ejemplo.</p>
        </div>
      </section>

      <section className="campo seccion" id="en-grupo" aria-labelledby="grupo-titulo">
        <div className="ancho grupo">
          <div className="grupo-texto" data-entra>
            <h2 id="grupo-titulo">Concéntrate con alguien, aunque esté lejos</h2>
            <p className="entrada">Pasas un código, ponen el teléfono boca abajo y empiezan a la vez.</p>
            <a className="ir" data-tipo="flor" href="#precios">Crear mi sala con Plus</a>
            <p className="menor">Hasta seis. Unirse es gratis y sin cuenta.</p>
          </div>
          <div className="sala" data-sala data-entra>
            <ul className="linked" style={{ '--n': SALA.length, '--at': '0ms' } as React.CSSProperties}>
              <svg className="linked-roots" viewBox={`0 0 ${SALA.length * 100} 30`} preserveAspectRatio="none" aria-hidden="true">
                {SALA.slice(1).map(([n], i) => {
                  const x = i * 100 + 50;
                  const raiz = `M${x} 4C${x + 22} 34 ${x + 38} 2 ${x + 50} 16S${x + 78} 34 ${x + 100} 4`;
                  return <g key={n}><path d={raiz} /><path d={raiz} className="linked-light" data-on="true" /></g>;
                })}
              </svg>
              {SALA.map(([nombre, tint, wearing]) => (
                <li key={nombre} className="linked-seat">
                  <button type="button" className="linked-pet" aria-label={`Saludar a la planta de ${nombre === 'Tú' ? 'ti' : nombre}`}>
                    <Brote stage={2} mood="calm" bloom={false} look={{ tint, wearing }} size={96} />
                  </button>
                  <strong>{nombre}</strong>
                  <span>En el enfoque</span>
                </li>
              ))}
            </ul>
            <p className="sala-dice" aria-live="polite">Toca una planta: las demás le responden.</p>
            <button type="button" className="ir" data-tipo="linea" data-levantar>Levantar el teléfono de Helecho</button>
          </div>
        </div>
      </section>

      <section className="ancho seccion" aria-labelledby="trae">
        <h2 id="trae">Empieza gratis. Crece con Plus</h2>
        <div className="trae">
          <div className="plus" data-entra>
            <h3>Plus</h3>
            <p>Todo lo gratis, y además:</p>
            <ul className="deseo">
              {DESEO.map(([titulo, dibujo], i) => <li key={titulo} data-bloque={(['cielo', 'miel', 'menta', 'miel', 'menta', 'cielo'] as const)[i]}><div aria-hidden="true">{dibujo}</div>{titulo}</li>)}
            </ul>
            <Desplegable titulo="Ver todo lo que abre Plus">
              {TABS.map((tab) => [tab, BUILT.filter((m) => m.tab === tab && !FREE.has(m.id))] as const).filter(([, l]) => l.length > 0).map(([tab, lista]) => (
                <section key={tab}>
                  <h3>{GRUPOS[tab]}</h3>
                  <ul>
                    {tab === 'focus' && <li><strong>Crear salas de enfoque en grupo</strong> Para dos a seis personas, de 15, 25 o 45 minutos</li>}
                    {tab === 'more' && <li><strong>Modo Estricto</strong> Firmas un reto de 7, 30, 60 o 90 días y cada día se cumple o se falla. Al terminarlo, Brote crece y gana accesorios que no se consiguen de otra forma. Sin Plus lo pruebas 7 días, una sola vez</li>}
                    {lista.map((m) => <Modulo key={m.id} id={m.id} />)}
                  </ul>
                </section>
              ))}
            </Desplegable>
          </div>
          <div className="gratis" data-bloque="menta" data-entra>
            <h3>Gratis</h3>
            <p>Para empezar hoy, sin límite de tiempo:</p>
            <ul className="tiene">{PARA_EMPEZAR.map((t) => <li key={t}><CheckIcon />{t}</li>)}</ul>
            <Desplegable titulo="Ver todo lo gratis">
              <ul>
                <li><strong>Hábitos y tareas</strong> Todos los que quieras, cada uno con su versión de dos minutos</li>
                {BUILT.filter((m) => FREE.has(m.id)).map((m) => <Modulo key={m.id} id={m.id} />)}
                <li><strong>Unirte a un enfoque en grupo</strong> Con el código que te pasen y un nombre de planta</li>
                <li><strong>Tu jardín</strong> Una flor por cada meta cumplida, con tu foto, la fecha y una nota</li>
                <li><strong>Brote</strong> Con tu nombre, color y accesorios, y una frase para cada momento del día. Si prefieres solo texto, se apaga</li>
                <li><strong>Tu ambiente</strong> La luz cambia con la hora, o eliges entre cinco ambientes y cuatro paisajes</li>
                <li><strong>Cuenta y copia</strong> Lo mismo en tu teléfono y tu tablet, o en un archivo tuyo</li>
              </ul>
            </Desplegable>
          </div>
        </div>
      </section>

      <section className="campo seccion" id="precios" aria-labelledby="precio">
        <div className="ancho precios">
          <h2 id="precio">Un año cuesta menos que seis meses</h2>
          <div className="planes">
            {/* Sin enlace, el botón avisa. Con enlace y cupos, lleva al pago; con los 20 vendidos, se esconde (legal.js). */}
            <div className="plan" data-fundador>
              <h3>Pase Fundador</h3>
              <p className="valor"><b data-precio>{usd(LAUNCH.founder_price)}</b> una sola vez</p>
              <p>Un solo pago, sin renovaciones, por todo lo de Plus mientras {APP_NAME} preste el servicio. <strong data-quedan /></p>
              <a className="ir" data-tipo="flor" data-ir hidden>Elegir el Pase Fundador</a>
              <button type="button" className="ir" data-tipo="flor" data-pronto>Elegir el Pase Fundador</button>
              <p role="status" data-aviso />
            </div>
            <div className="plan" data-anual>
              <h3>Plan anual <span className="ahorro">Ahorras {$.porcentaje}{'\u00a0'}%</span></h3>
              <p className="valor"><b>{$.anio}</b> al año</p>
              <p>En vez de {$.doceMeses} mes a mes. Se paga completo una vez al año.</p>
              <Ir a={DATOS.year || null} tipo="flor" falta="falta el enlace de Hotmart">Elegir el plan anual</Ir>
            </div>
            <div className="plan">
              <h3>Plan mensual</h3>
              <p className="valor"><b>{$.mes}</b> al mes</p>
              <Ir a={DATOS.month || null} tipo="linea" falta="falta el enlace de Hotmart">Elegir el plan mensual</Ir>
            </div>
            {/* Una sola vez, bajo los botones de compra y para todos los planes. */}
            <p className="garantia"><ShieldIcon /><span><strong>{GARANTIA_DIAS} días de garantía.</strong> Si no es para ti, pides la devolución de tu primer pago dentro de los {GARANTIA_DIAS} días siguientes a la compra.</span></p>
          </div>
          <div className="letra">
            <p className="menor">Los planes abren lo mismo. Pagas en Hotmart y en tu moneda, con los impuestos de tu país si aplican: en Colombia, unos $25.000 al mes o $140.000 al año. La suscripción se renueva sola hasta que la canceles. Lee los <a href="terminos.html">términos</a>.</p>
            <p className="regalo"><strong>¿Prefieres probar antes?</strong> Al tercer día con algo hecho abres una semana de Plus de regalo, sin tarjeta y sin cobro. Crear salas, los conectores y los retos del Modo Estricto, al comprar.</p>
          </div>
        </div>
      </section>

      <Jardin />

      <section className="ancho seccion preguntas" id="preguntas" aria-labelledby="dudas">
        <h2 id="dudas">Por si te queda alguna duda</h2>
        <div>{PREGUNTAS.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}</div>
      </section>

      <section className="campo cierre" aria-labelledby="cierre">
        <div className="ancho">
          <h2 id="cierre">{APP_TAGLINE}</h2>
          <div className="acciones">
            <Empezar />
          </div>
          <p className="menor">Un proyecto pequeño, hecho en Colombia.</p>
          <div className="cierre-brote" aria-hidden="true"><Brote stage={4} mood="happy" bloom size={170} /></div>
        </div>
      </section>
      <Pie />
    </>
  );
}

/** Lo que hace cada pestaña, para agrupar lo de Plus. */
const GRUPOS = { today: 'Hoy', focus: 'Para concentrarte', grow: 'Para crecer', progress: 'Para entenderte', more: 'Para organizarte' } as const;

const Desplegable = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <details className="caja"><summary>{titulo}</summary><div className="caja-dentro">{children}</div></details>
);

/** El invernadero de Hoy, en líneas: se dibuja solo al abrir y el sol sube detrás de Brote. */
const Invernadero = () => (
  <svg className="invernadero" viewBox="0 0 520 300" aria-hidden="true">
    <circle className="halo" cx="372" cy="104" r="66" /><circle className="sol" cx="372" cy="104" r="38" />
    <g className="vidrios">
      <path pathLength="1" d="M20 300V170C20 80 140 20 260 14C380 20 500 80 500 170V300" />
      <path pathLength="1" d="M140 300V52" /><path pathLength="1" d="M260 300V14" /><path pathLength="1" d="M380 300V52" />
      <path pathLength="1" d="M20 176H500" />
    </g>
    <g className="polen">{[[90, 210], [150, 130], [205, 236], [318, 190], [420, 226], [456, 150]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 3 : 4} style={{ animationDelay: `${i * -1.3}s` }} />)}</g>
  </svg>
);

function Modulo({ id }: { id: keyof typeof es.modules }) {
  const [nombre, nota] = es.modules[id];
  return <li><strong>{nombre}</strong> {nota}</li>;
}
