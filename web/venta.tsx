import { APP_NAME, APP_TAGLINE } from '../src/config/brand.ts';
import { LAUNCH } from '../src/config/launch.ts';
import { LIBRARY } from '../src/content/library.ts';
import { BUILT, FREE, flowerFor, TABS, usd, type CompanionLook, type Tint } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { bloomOf, plantFor } from '../src/screens/grow/Trail.tsx';
import { Brote } from '../src/ui/Brote.tsx';
import { ShieldIcon } from '../src/ui/icons.tsx';
import { Plant } from '../src/ui/Plant.tsx';
import { DATOS, GARANTIA_DIAS } from './datos.ts';
import { Jardin } from './jardin.tsx';
import { Cabecera, Empezar, Ir, Pie } from './partes.tsx';
import { Pila } from './pila.tsx';
import { Correo, Dato } from './sitio.tsx';
import { cuentas } from './precios.ts';

const $ = cuentas();
/** Las mismas ideas y versiones cortas que trae la app. */
const DEMO = ['Entrenar', 'Leer 10 páginas', 'Avanzar mi proyecto', 'Ordenar 10 minutos', 'Estudiar otro idioma', 'Dibujar']
  .map((title) => LIBRARY.flatMap((a) => a.ideas).find((i) => i.title === title)!);
const ETAPAS = [0, 1, 2, 3, 4] as const;

const DIAS: [pasa: string, hace: string][] = [
  ['Ayer no hiciste nada', 'Ninguna racha vuelve a cero. Lo que ya hiciste sigue contando y hoy retomas donde ibas.'],
  ['Tienes cuarenta pendientes', 'Ves una sola acción a la vez. El resto espera guardado, sin fechas vencidas en rojo.'],
  ['Hoy no tienes energía', 'Bajas la pila y lo que no cabe pasa a otro día. Si la subes, vuelve.'],
];
const MOMENTOS: [foto: string, alt: string, plan: 'Gratis' | 'Plus', titulo: string, texto: string][] = [
  ['hoy', 'La pantalla Hoy con una acción, «Caminar», los botones Hecho, Solo 2 min, Otra y Hoy descanso, y la pila de energía cargada, en verde', 'Gratis', 'Una sola cosa a la vez', 'Abres y ya sabes por dónde empezar. Si no te sirve, tocas «Otra». Y «Hoy descanso» también vale.'],
  ['enfoque', 'La pantalla Enfoque: 25 minutos, la planta junto a la mascota, los botones «Modo caja / Boca abajo» y «En grupo», la duración, los sonidos y Empezar', 'Gratis', 'Concentrarte acompañado', 'Lluvia, olas o río, y una planta que crece mientras sigues. Si pones el teléfono boca abajo, te avisa cuando lo levantas.'],
  ['semana', 'Tu semana en un minuto: cuántas acciones hiciste y en qué días, con la cara de cómo estuviste cada uno', 'Plus', 'Ver que sí avanzaste', 'Tu semana en un minuto, ya armada: lo que hiciste, cómo estuviste y lo bueno que anotaste.'],
  ['progreso', 'El año en píxeles: un cuadro por día, más intenso cuando el ánimo fue mejor', 'Plus', 'Tu año en colores', 'Cada día queda pintado. En los meses difíciles se ve todo lo que igual hiciste.'],
];
/** La sala de muestra: las mismas plantas unidas que se ven en la app. */
const SALA: [nombre: string, color: Tint, puesto: CompanionLook['wearing']][] = [['Menta', 'green', { face: 'glasses' }], ['Helecho', 'sky', { head: 'beanie' }], ['Tú', 'lilac', { neck: 'bowtie' }]];
/** Los tres beneficios de Plus que van primero, aquí y en la app. */
const MEJOR: [id: keyof typeof es.plan.best, dibujo: React.ReactNode][] = [
  ['rooms', SALA.slice(0, 2).map(([n, tint, wearing]) => <Brote key={n} stage={2} mood="happy" bloom={false} look={{ tint, wearing }} size={64} />)],
  ['goals', ([[7, 'peach'], [30, 'sky'], [14, 'rose']] as const).map(([dias, color]) => <Plant key={color} size={plantFor(dias)} flower={flowerFor(dias)} bloom={bloomOf(color)} width={42} />)],
  ['week', [3, 1, 4, 0, 5, 2, 4].map((n, i) => <i key={i} style={{ background: `var(--year-${n})` }} />)],
];
const PREGUNTAS: [string, string][] = [
  ['¿Está en la App Store o en Google Play?', `Todavía no. ${APP_NAME} se instala desde el navegador. En iPhone: Safari, Compartir, Agregar a inicio. En Android, Chrome te ofrece instalarla. Queda con su ícono y abre sin internet.`],
  ['¿Cómo se activa Plus después de pagar?', 'Entras a la app con el correo de tu compra: con Google, si es de Google, o con un código que te llega ahí. Plus se abre solo. Si pagaste con otro correo, lo unes en Más, Plus.'],
  ['¿Cómo cancelo?', 'Desde tus compras en Hotmart, cuando quieras. El plan anual y el mensual se renuevan solos hasta ese momento. Plus sigue abierto hasta el final del periodo que ya pagaste y no hay más cobros.'],
  ['Si dejo de pagar, ¿pierdo lo mío?', 'No. Los módulos de Plus se esconden con lo que guardaste adentro y vuelven si regresas. Todo lo gratis sigue funcionando.'],
  ['¿Puedo pagar en mi moneda?', 'Hotmart reconoce tu país y te muestra el total en tu moneda y los medios de pago disponibles antes de que confirmes.'],
  ['¿Me manda recordatorios?', 'No envía notificaciones. Desde la app puedes poner un aviso diario en el calendario de tu teléfono, atado a algo que ya haces, como desayunar.'],
  ['¿Y si cambio de teléfono?', 'Con una cuenta gratis, lo tuyo aparece en el nuevo; el ánimo, la energía y las notas, solo si autorizas guardarlos en la nube. Las fotos de tu jardín no se suben: pasan con la copia de seguridad, un archivo tuyo que también sirve si no tienes cuenta.'],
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
            <p className="entrada">{APP_NAME} es la app de hábitos sin rachas que se rompen ni regaños. Haces la versión corta, y con las semanas ves que sí avanzaste.</p>
            <div className="acciones">
              <Empezar />
              <a className="ir" data-tipo="linea" href="#precios">Ver precios</a>
            </div>
            <p className="menor">Empieza gratis, sin tarjeta ni anuncios. <span data-plus>Plus cuesta {$.anio} al año.</span> Funciona en iPhone y Android, desde el navegador.</p>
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

      <section className="ancho seccion" aria-labelledby="malos">
        <h2 id="malos">Hecha para cuando el día sale mal</h2>
        <dl className="dias">
          {DIAS.map(([pasa, hace]) => <div key={pasa} data-entra><dt>{pasa}</dt><dd>{hace}</dd></div>)}
        </dl>
        <Pila />
      </section>

      <section className="seccion banda" id="un-dia" aria-labelledby="dia-titulo">
        <div className="ancho">
          <h2 id="dia-titulo">Lo que ves al usarla</h2>
          <ol className="momentos" tabIndex={0} aria-labelledby="dia-titulo">
            {MOMENTOS.map(([foto, alt, plan, titulo, texto]) => (
              <li key={foto} data-entra>
                <picture>
                  <source srcSet={`img/${foto}-dark.webp`} media="(prefers-color-scheme: dark)" />
                  <img src={`img/${foto}-light.webp`} alt={alt} width="624" height="1248" loading="lazy" />
                </picture>
                <span className="sello" data-plan={plan}>{plan}</span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
          <p className="menor centro">Pantallas reales de la app con datos de ejemplo.</p>
        </div>
      </section>

      <section className="ancho seccion" aria-labelledby="trae">
        <h2 id="trae">Lo de cada día es gratis. Plus abre el resto</h2>
        <ul className="mejor">
          {MEJOR.map(([id, dibujo]) => (
            <li key={id} data-entra>
              <div aria-hidden="true">{dibujo}</div>
              <h3>{es.plan.best[id][0]}</h3>
              <p>{es.plan.best[id][1]}</p>
            </li>
          ))}
        </ul>
        <div className="trae">
          <div className="gratis" data-entra>
            <Desplegable titulo="Gratis" nota="Para tus días, sin límite de tiempo" cuantas={BUILT.filter((m) => FREE.has(m.id)).length + 6}>
              <ul>
                <li><strong>Hábitos y tareas</strong> Todos los que quieras, cada uno con su versión de dos minutos</li>
                {BUILT.filter((m) => FREE.has(m.id)).map((m) => <Modulo key={m.id} id={m.id} />)}
                <li><strong>Unirte a un enfoque en grupo</strong> Con el código que te pasen y un apodo</li>
                <li><strong>Tu jardín</strong> Una flor por cada meta cumplida, con tu foto, la fecha y una nota</li>
                <li><strong>Brote</strong> Con tu nombre, color y accesorios, y una frase para cada momento del día. Si prefieres solo texto, se apaga</li>
                <li><strong>Tu ambiente</strong> La luz cambia con la hora, o eliges entre cinco ambientes y cuatro paisajes</li>
                <li><strong>Cuenta y copia</strong> Lo mismo en tu teléfono y tu tablet, o en un archivo tuyo</li>
              </ul>
            </Desplegable>
          </div>
          <div className="plus" data-entra>
            <Desplegable titulo="Plus" nota="Todo lo gratis, y además" cuantas={BUILT.filter((m) => !FREE.has(m.id)).length + 1}>
              {TABS.map((tab) => [tab, BUILT.filter((m) => m.tab === tab && !FREE.has(m.id))] as const).filter(([, l]) => l.length > 0).map(([tab, lista]) => (
                <section key={tab}>
                  <h3>{GRUPOS[tab]}</h3>
                  <ul>
                    {tab === 'focus' && <li><strong>Crear salas de enfoque en grupo</strong> Para dos a seis personas, de 15, 25 o 45 minutos</li>}
                    {lista.map((m) => <Modulo key={m.id} id={m.id} />)}
                  </ul>
                </section>
              ))}
            </Desplegable>
          </div>
        </div>
      </section>

      <section className="campo seccion" id="precios" aria-labelledby="precio">
        <div className="ancho precios">
          <div>
            <h2 id="precio">Un año de Plus cuesta menos que seis meses sueltos</h2>
          </div>
          <div className="planes">
            {/* Sale solo si hay enlace y quedan cupos: lo dice el servidor al abrir (legal.js). */}
            <div className="plan" data-fundador hidden>
              <h3>Pase Fundador</h3>
              <p className="valor"><b data-precio>{usd(LAUNCH.founder_price)}</b> una sola vez</p>
              <p>Un solo pago, sin renovaciones, por todo lo de Plus mientras {APP_NAME} preste el servicio. <strong data-quedan /></p>
              <a className="ir" data-tipo="flor" data-ir>Elegir el Pase Fundador</a>
              <Garantia />
            </div>
            <div className="plan" data-anual>
              <h3>Plan anual <span className="ahorro">Ahorras {$.porcentaje}{'\u00a0'}%</span></h3>
              <p className="valor"><b>{$.anio}</b> al año</p>
              <p>En vez de {$.doceMeses} pagando mes a mes. Se paga completo una vez al año.</p>
              <Ir a={DATOS.year || null} tipo="flor" falta="falta el enlace de Hotmart">Elegir el plan anual</Ir>
              <Garantia />
            </div>
            <div className="plan">
              <h3>Plan mensual</h3>
              <p className="valor"><b>{$.mes}</b> al mes</p>
              <p>Lo mismo que el anual, pagando mes a mes.</p>
              <Ir a={DATOS.month || null} tipo="linea" falta="falta el enlace de Hotmart">Elegir el plan mensual</Ir>
              <Garantia />
            </div>
            <p className="menor">La suscripción, anual o mensual, se renueva sola hasta que la canceles. Lee los <a href="terminos.html">términos</a>.</p>
          </div>
          <ul className="letra">
            <li><strong>Pruébalo antes.</strong> Al tercer día con algo hecho abres una semana de Plus de regalo, sin tarjeta y sin cobro. Crear salas y los conectores llegan al comprar.</li>
            <li><strong>Si no es para ti.</strong> Pide la devolución de tu primer pago dentro de los {GARANTIA_DIAS} días siguientes a la compra.</li>
            <li><strong>Pagas en Hotmart.</strong> Ves el total en tu moneda, con los impuestos de tu país si aplican: en Colombia, unos $25.000 al mes o $140.000 al año. Luego entras a la app con el correo de tu compra y Plus se abre solo.</li>
          </ul>
        </div>
      </section>

      <section className="campo seccion" id="en-grupo" aria-labelledby="grupo-titulo">
        <div className="ancho grupo">
          <div className="grupo-texto" data-entra>
            <h2 id="grupo-titulo">Concéntrate con alguien, aunque esté lejos</h2>
            <p className="entrada">Hasta seis personas cuidan una misma planta. Comparten un código, ponen el teléfono boca abajo y empiezan a la vez.</p>
            <p className="menor">Unirse es gratis y sin cuenta. Crear la sala es de Plus.</p>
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

      <Jardin />

      <section className="ancho seccion quien" aria-labelledby="quien">
        <h2 id="quien">Quién está detrás</h2>
        <p className="entrada">{APP_NAME} es un proyecto pequeño, hecho en Colombia para los días sin ganas. Sin anuncios.</p>
        <p>La ofrece <Dato de="name" />, desde <Dato de="city" />.</p>
        <p>Si algo falla o no se entiende, escribe a <Correo />.</p>
      </section>

      <section className="ancho seccion tuyo" aria-labelledby="tuyo">
        <h2 id="tuyo">Lo que escribes es tuyo</h2>
        <ul>
          <li><strong>Sin cuenta, lo que escribes no sale de tu teléfono.</strong> Solo tu apodo, si te enfocas en grupo. Si creas la cuenta, es para verlo en tus otros equipos.</li>
          <li><strong>Sin anuncios ni rastreadores.</strong> {APP_NAME} vive de sus suscripciones.</li>
          <li><strong>La borras tú.</strong> Tu cuenta y todo lo que hay en la nube, desde la misma app. <a href="privacidad.html">Cómo cuidamos tus datos</a></li>
        </ul>
      </section>

      <section className="ancho seccion preguntas" id="preguntas" aria-labelledby="dudas">
        <h2 id="dudas">Preguntas</h2>
        <div>{PREGUNTAS.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}</div>
      </section>

      <section className="campo cierre" aria-labelledby="cierre">
        <div className="ancho">
          <h2 id="cierre">{APP_TAGLINE}</h2>
          <p className="entrada">Ábrela, elige una cosa y dale dos minutos.</p>
          <Empezar />
          <div className="cierre-brote" aria-hidden="true"><Brote stage={4} mood="happy" bloom size={170} /></div>
        </div>
      </section>
      <Pie />
    </>
  );
}

/** Lo que hace cada pestaña, para agrupar lo de Plus. */
const GRUPOS = { today: 'Hoy', focus: 'Para concentrarte', grow: 'Para crecer', progress: 'Para entenderte', more: 'Para organizarte' } as const;

/** Va junto a cada botón de compra: quien duda no la busca más abajo. */
const Garantia = () => <p className="garantia"><ShieldIcon /> {GARANTIA_DIAS} días de garantía</p>;

function Desplegable({ titulo, nota, cuantas, children }: { titulo: string; nota: string; cuantas: number; children: React.ReactNode }) {
  return (
    <details className="caja">
      <summary><span><b>{titulo}</b><span className="caja-nota">{nota}</span></span><span className="caja-n">{cuantas} funciones</span></summary>
      <div className="caja-dentro">{children}</div>
    </details>
  );
}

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
