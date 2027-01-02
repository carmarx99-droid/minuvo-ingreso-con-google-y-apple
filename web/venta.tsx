import { APP_NAME, APP_TAGLINE } from '../src/config/brand.ts';
import { LIBRARY } from '../src/content/library.ts';
import { FOUNDER_PRICE } from '../src/config/plans.ts';
import { BUILT, FREE, flowerFor, TABS, usd, type CompanionLook, type Tint } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { bloomOf, plantFor } from '../src/screens/grow/Trail.tsx';
import { Brote } from '../src/ui/Brote.tsx';
import { BoltIcon, CalendarIcon, CardsIcon, CheckIcon, PlugIcon, ShieldIcon } from '../src/ui/icons.tsx';
import { Plant } from '../src/ui/Plant.tsx';
import { DATOS, GARANTIA_DIAS } from './datos.ts';
import { Cabecera, Empezar, Ir, Pie } from './partes.tsx';
import { Pila } from './pila.tsx';
import { cuentas, enPesos } from './precios.ts';

const $ = cuentas();
const cop = enPesos();
/** Las mismas ideas y versiones cortas que trae la app. */
const DEMO = ['Entrenar', 'Leer 10 páginas', 'Ordenar 10 minutos', 'Dibujar']
  .map((title) => LIBRARY.flatMap((a) => a.ideas).find((i) => i.title === title)!);
const ETAPAS = [0, 1, 2, 3, 4] as const;

/** La sala de muestra: las mismas plantas unidas que se ven en la app. */
const SALA: [nombre: string, color: Tint, puesto: CompanionLook['wearing']][] = [['Menta', 'green', { face: 'glasses' }], ['Helecho', 'sky', { head: 'beanie' }], ['Tú', 'lilac', { neck: 'bowtie' }]];
const color = (n: number) => ({ background: `var(--year-${n})` });
/** Lo más deseable de Plus, con su dibujo y sin contar funciones: un «14 y 16» se lee como si Plus sumara dos. */
const DESEO: [titulo: string, dibujo: React.ReactNode][] = [
  ['Salas de enfoque con amigos', SALA.map(([n, tint, wearing]) => <Brote key={n} stage={2} mood="happy" bloom={false} look={{ tint, wearing }} size={40} />)],
  ['Varias metas y tu semana armada', ([[7, 'peach'], [30, 'sky'], [14, 'rose']] as const).map(([dias, c]) => <Plant key={c} size={plantFor(dias)} flower={flowerFor(dias)} bloom={bloomOf(c)} width={26} />)],
  ['Modo Estricto de 7 a 90 días, con premios para Brote', <span key="e" className="reto">{Array.from({ length: 14 }, (_, i) => <i key={i} data-lleno={i < 9 && i !== 4 || undefined} data-no={i === 4 || undefined} />)}</span>],
  ['Tu año en colores', <span key="a" className="anio">{Array.from({ length: 36 }, (_, i) => <i key={i} style={color([2, 4, 1, 3, 5, 0, 4, 3, 2, 5, 1][(i * 7) % 11]!)} />)}</span>],
  ['Rutinas guiadas', <span key="r" className="rutina">{[5, 4, 1].map((n) => <i key={n} style={color(n)} />)}</span>],
  ['Calendario, Siri, Notion y Anki', [CalendarIcon, BoltIcon, PlugIcon, CardsIcon].map((I, i) => <I key={i} />)],
];
const PARA_EMPEZAR = ['Hábitos y tareas, sin límite', 'Con su versión de dos minutos', 'Temporizador con lluvia, olas o río', 'Una meta a la vez, y tu jardín'];
const PREGUNTAS: [string, React.ReactNode][] = [
  ['¿Quién ve lo que escribo?', <>Lo que escribes es tuyo. Sin cuenta, no sale de tu teléfono. No hay anuncios ni rastreadores, y lo borras cuando quieras. <a href="privacidad.html">Cómo cuidamos tus datos</a></>],
  ['¿Y si no me sirve?', <>Tienes {GARANTIA_DIAS} días desde la compra en la web para pedir la devolución de tu primer pago. La suscripción se cancela desde tus compras en Hotmart, cuando quieras.</>],
  ['¿Qué pasa si falto un día?', 'Nada vuelve a cero. Al volver, lo tuyo sigue ahí y empiezas por una sola cosa de dos minutos.'],
  ['¿Cómo la instalo en el celular?', `En iPhone: abre ${APP_NAME} en Safari, toca Compartir y Agregar a inicio. En Android, Chrome te ofrece instalarla. Queda con su ícono y abre sin internet.`],
];
const CONFIANZA = ['Un poco también cuenta', 'Sin rastreadores ni píxeles', 'Funciona sin internet', `Garantía web de ${GARANTIA_DIAS} días`];

/** El mismo precio en las dos monedas: la página muestra una (moneda.js). */
const Precio = ({ en, enCop, children }: { en: React.ReactNode; enCop: React.ReactNode; children?: React.ReactNode }) => (
  <>
    <span data-usd>{en}</span>
    <span data-cop>{enCop}</span>
    {children}
  </>
);
const Foto = ({ de, alt }: { de: string; alt: string }) => (
  <picture>
    <source srcSet={`img/${de}-dark.webp`} media="(prefers-color-scheme: dark)" />
    <img src={`img/${de}-light.webp`} alt={alt} width="624" height="1248" loading="lazy" />
  </picture>
);

export function Venta() {
  const primera = DEMO[0]!;
  return (
    <>
      <Cabecera />
      <div className="campo cielo">
        <main className="portada ancho">
          <div className="portada-texto">
            <h1>Para los días sin ganas, {'2\u00a0minutos'} bastan</h1>
            <p className="entrada">Ajusta tu día a tu energía real. Sin rachas que vuelven a cero, sin anuncios ni rastreadores.</p>
            <div className="acciones">
              <Empezar />
            </div>
            <p className="menor">Sin tarjeta. Empieza sin crear cuenta, en 10 segundos.</p>
          </div>
          <Pila />
        </main>
      </div>

      <ul className="confianza" data-bloque="menta">{CONFIANZA.map((c) => <li key={c}><CheckIcon />{c}</li>)}</ul>

      <section className="seccion" id="como" aria-labelledby="como-titulo">
        <div className="ancho">
          <h2 id="como-titulo">Así se usa en un día cualquiera</h2>
          <ol className="momentos" tabIndex={0} aria-labelledby="como-titulo">
            <li data-entra data-bloque="miel">
              <div><h3>1. Mide tu energía hoy</h3><p>Desliza la pila. Tu día se acomoda a lo que hay.</p></div>
              <Foto de="hoy" alt="La pantalla Hoy con una sola acción, Brote y la pila de energía" />
            </li>
            <li data-entra data-bloque="menta">
              <div><h3>2. Haz solo 2 minutos</h3><p>Prueba: marca una y mira a Brote.</p></div>
              <div className="demo" data-etapa="0">
                <div className="demo-brote" aria-hidden="true">
                  {ETAPAS.map((e) => <Brote key={e} stage={e} mood={e === 0 ? 'calm' : 'happy'} bloom={e === 4} size={110} />)}
                </div>
                <div className="fichas">
                  {DEMO.map((i, n) => <button key={i.title} type="button" aria-pressed={n === 0} data-corta={i.micro}>{i.title}</button>)}
                </div>
                <p className="corta" aria-live="polite"><span>Hoy basta con esto:</span> <strong>{primera.micro}</strong></p>
                <button type="button" className="ir" data-tipo="campo" data-hecho>Ya lo hice</button>
              </div>
            </li>
            <li data-entra data-bloque="cielo">
              <div><h3>3. Sostén tu ritmo</h3><p>Tu año en colores, también con los días difíciles.</p></div>
              <Foto de="progreso" alt="El año en píxeles: un cuadro por día, más intenso cuando el ánimo fue mejor" />
            </li>
          </ol>
          <p className="menor centro">Pantallas reales de la app con datos de ejemplo.</p>
        </div>
      </section>

      <section className="ancho seccion" id="trae" aria-labelledby="trae-titulo">
        <h2 id="trae-titulo">Empieza gratis. Crece con Plus</h2>
        <div className="trae">
          <div className="plus" data-entra>
            <h3>Plus</h3>
            <p>Todo lo gratis, y además:</p>
            <ul className="deseo">
              {DESEO.map(([titulo, dibujo], i) => <li key={titulo} data-bloque={(['cielo', 'miel', 'menta', 'miel', 'menta', 'cielo'] as const)[i]}><div aria-hidden="true">{dibujo}</div>{titulo}</li>)}
            </ul>
            <div className="sala" id="salas" data-sala>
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
                      <Brote stage={2} mood="calm" bloom={false} look={{ tint, wearing }} size={76} />
                    </button>
                    <strong>{nombre}</strong>
                    <span>En el enfoque</span>
                  </li>
                ))}
              </ul>
              <p className="sala-dice" aria-live="polite">Toca una planta: las demás le responden.</p>
              <button type="button" className="ir" data-tipo="linea" data-levantar>Levantar el teléfono de Helecho</button>
              <p className="menor">Salas de dos a seis. Unirse es gratis y sin cuenta.</p>
            </div>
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

      <section className="campo seccion" id="precios" aria-labelledby="precio" data-moneda="usd">
        <div className="ancho precios">
          <h2 id="precio">Un año cuesta menos que seis meses</h2>
          {/* Sin JavaScript se ven dólares y no hay nada que elegir. */}
          <div className="monedas" role="group" aria-label="Moneda" hidden>
            <button type="button" data-elige="usd" aria-pressed="true">USD</button>
            <button type="button" data-elige="cop" aria-pressed="false">COP</button>
          </div>
          <div className="planes">
            <div className="plan" data-entra>
              <h3>Mensual</h3>
              <p className="valor"><Precio en={<><b>{$.mes}</b> al mes</>} enCop={<><b>{cop.mes}</b> COP al mes</>} /></p>
              <p><Precio en={<>Doce meses así suman {$.doceMeses}.</>} enCop={<>Doce meses así suman COP {cop.doceMeses}.</>} /></p>
              <Ir a={DATOS.month || null} tipo="linea" falta="falta el enlace de Hotmart">Elegir el plan mensual</Ir>
            </div>
            <div className="plan" data-anual data-entra>
              <h3>Anual <span className="ahorro">Más popular</span></h3>
              <p className="valor"><Precio en={<><b>{$.anio}</b> al año</>} enCop={<><b>{cop.anio}</b> COP al año</>} /></p>
              <p><Precio en={<><strong>Más de {$.mesesGratis} meses gratis.</strong> Sale a {$.alMes} al mes y ahorras {$.ahorrado} frente a {$.doceMeses}.</>}
                enCop={<><strong>Ahorras {cop.porcentaje}{'\u00a0'}%</strong> frente a pagar doce meses (COP {cop.doceMeses}).</>} /></p>
              <p>Se paga completo una vez al año.</p>
              <Ir a={DATOS.year || null} tipo="flor" falta="falta el enlace de Hotmart">Elegir el plan anual</Ir>
            </div>
            {/* Sin enlace, el botón avisa. Con enlace y cupos, lleva al pago; con los 20 vendidos, se esconde (legal.js). */}
            <div className="plan" data-fundador data-entra>
              <h3>Pase Fundador</h3>
              <p className="valor"><Precio en={<><b data-precio>{usd(FOUNDER_PRICE)}</b> una sola vez</>} enCop={<><b>{cop.fundador}</b> COP una sola vez</>} /></p>
              <p>Edición limitada para los primeros fundadores. Sin renovaciones, todo lo de Plus mientras {APP_NAME} preste el servicio. <strong data-quedan /></p>
              <a className="ir" data-tipo="linea" data-ir hidden>Elegir el Pase Fundador</a>
              <button type="button" className="ir" data-tipo="linea" data-pronto>Elegir el Pase Fundador</button>
              <p role="status" data-aviso />
            </div>
          </div>
          <div className="letra">
            {/* La garantía, bajo los botones de compra y para todos los planes. */}
            <p className="garantia"><ShieldIcon /><span><strong>{GARANTIA_DIAS} días de garantía en la web.</strong> Si no es para ti, pides la devolución de tu primer pago dentro de los {GARANTIA_DIAS} días siguientes a la compra.</span></p>
            <p className="sello-privado"><strong>Tus hábitos viven en tu dispositivo.</strong> Sin rastreadores ni anuncios.</p>
            <p className="menor" data-cop>Paga en pesos con PSE, Nequi o Efecty vía Hotmart.</p>
            <p className="menor">Los planes abren lo mismo. Pagas en Hotmart, con los impuestos de tu país si aplican. La suscripción se renueva sola hasta que la canceles. Lee los <a href="terminos.html">términos</a>.</p>
            <p className="regalo"><strong>¿Prefieres probar antes?</strong> Al tercer día con algo hecho abres una semana de Plus de regalo, sin tarjeta y sin cobro. Crear salas, los conectores y los retos del Modo Estricto, al comprar.</p>
          </div>
        </div>
      </section>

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

function Modulo({ id }: { id: keyof typeof es.modules }) {
  const [nombre, nota] = es.modules[id];
  return <li><strong>{nombre}</strong> {nota}</li>;
}
