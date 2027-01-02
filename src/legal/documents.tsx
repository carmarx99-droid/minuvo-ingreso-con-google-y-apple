import { createContext, use, type ReactNode } from 'react';
import { APP_NAME } from '../config/brand.ts';
import { STORE } from '../config/store.ts';
import { GUARANTEE_DAYS, PRICES, PRICES_COP } from '../config/plans.ts';
import { FOUNDER_SEATS, usd, type Owner } from '../domain/index.ts';

/**
 * La política de datos y los términos, en un solo lugar: los muestran la app, sus dos páginas públicas y el sitio de venta.
 * La app de las tiendas muestra los mismos, sin lo que solo pasa en la web: ahí no se puede hablar de otra forma de pagar (`STORE`).
 * Si cambia algo que necesite una autorización nueva, cambia también `version.ts`.
 */
export interface Doc {
  title: string;
  short: ReactNode[];
  sections: [id: string, title: string, body: ReactNode][];
}
/** Quién responde por los datos y, para cada dato que falte, qué se muestra en su lugar. */
export const Facts = createContext<{ owner: Owner; gap: (key: keyof Owner) => string }>({
  owner: { name: '', nit: '', city: '', address: '', phone: '', email: '', since: '', site: '' }, gap: () => 'por completar',
});
/** `data-owner`: las páginas públicas de la app lo llenan al abrirse, con lo escrito en Administración. */
export function Fact({ of }: { of: keyof Owner }) {
  const { owner, gap } = use(Facts);
  return owner[of] ? <span data-owner={of}>{owner[of]}</span> : <mark className="falta" data-owner={of}>{gap(of)}</mark>;
}
const Mail = () => {
  const { owner } = use(Facts);
  return owner.email ? <a href={`mailto:${owner.email}`}>{owner.email}</a> : <Fact of="email" />;
};
const Out = ({ to, children }: { to: string; children: string }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
const Table = ({ heads, rows }: { heads: string[]; rows: ReactNode[][] }) => (
  <table>
    <thead><tr>{heads.map((t) => <th key={t} scope="col">{t}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-l={heads[j]}>{c}</td>)}</tr>)}</tbody>
  </table>
);

/** El cuerpo de un documento. Quien lo muestra pone el título, los estilos y lo de alrededor. */
export const DocBody = ({ doc }: { doc: Doc }) => (
  <>
    <p className="menor">Rige desde: <Fact of="since" /></p>
    <section className="corto" aria-labelledby="corto">
      <h2 id="corto">En pocas palabras</h2>
      <ul>{doc.short.map((c, i) => <li key={i}>{c}</li>)}</ul>
      <p className="menor">Este resumen ayuda a leer; lo que obliga es el texto completo.</p>
    </section>
    <nav aria-label="Contenido"><ol>{doc.sections.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ol></nav>
    {doc.sections.map(([id, t, body], i) => <section key={id} aria-labelledby={id}><h2 id={id}>{i + 1}. {t}</h2>{body}</section>)}
  </>
);

export const PRIVACY: Doc = {
  title: 'Política de tratamiento de datos personales',
  short: [
      'Sin cuenta, lo que escribes se queda en tu teléfono y no lo recibimos. Las excepciones son el nombre de planta que uses en «Enfoque en grupo», que se borra en un día, y la calificación que decidas enviarnos.',
      'Con cuenta, lo guardamos en la nube solo para sincronizar tus equipos y para los conectores que enciendas.',
    'Tu ánimo, tu energía y tus notas suben solo si lo autorizas aparte. Es opcional.',
      'No vendemos tus datos, no hay anuncios y no usamos rastreadores.',
      'Contamos cuántas veces pasan algunas cosas, sin saber quién las hizo.',
      'Puedes borrar tu cuenta y todo su contenido desde la app, cuando quieras.',
    ],
  sections: [
    ['responsable', 'Quién responde por tus datos', (
    <>
      <p>El responsable del tratamiento es:</p>
      <Table heads={['Dato', 'Valor']} rows={[
        ['Nombre o razón social', <Fact of="name" />], ['NIT', <Fact of="nit" />], ['Domicilio', <><Fact of="city" />, Colombia</>],
        ['Dirección', <Fact of="address" />], ['Correo', <Mail />], ['Teléfono', <Fact of="phone" />],
      ]} />
      <p>Las peticiones, consultas y reclamos sobre datos se atienden en ese mismo correo. Esta política cubre la app {APP_NAME} y este sitio, y sigue la Ley 1581 de 2012 y el Decreto 1074 de 2015 de Colombia.</p>
    </>
    )],
    ['datos', 'Qué datos usamos y para qué', (
    <>
      <Table heads={['Dato', 'Cuándo', 'Para qué']} rows={[
        ['Todo lo que escribes en la app, salvo tu nombre en una sala', 'Sin cuenta', 'Nada: se guarda en tu dispositivo y no nos llega'],
        ['El nombre de planta que eliges, el código de la sala y si sigues en el enfoque', 'Con o sin cuenta, solo si entras a un «Enfoque en grupo»', 'Mostrarlos a las personas de esa sala'],
        ['Tu correo', 'Al crear una cuenta', 'Enviarte el código de entrada e identificar tu cuenta'],
        ['Tu correo, tu nombre y, en el caso de Google, tu foto', 'Si eliges entrar con Google o Apple', 'Identificar tu cuenta. La app usa solo el correo'],
        ['La imagen de tu resumen', 'Con o sin cuenta, si la compartes', 'Nada: se crea en tu dispositivo y va solo a donde tú la envíes'],
        ['Las fotos que pones en tu jardín y las de prueba del Modo Estricto', 'Con o sin cuenta', 'Nada: se guardan solo en tu dispositivo y en la copia que tú descargues. En iPhone, la copia de seguridad de tu propio iCloud puede incluir lo que guarda la app'],
        ['Hábitos, tareas, metas, caminos con sus notas, fechas, rutinas, tarjetas, sesiones y ajustes, como tu zona horaria, y tus retos del Modo Estricto, con sus fechas y si pediste salir', 'Con cuenta', 'Guardarlos y mostrarlos igual en tus equipos'],
        ['Ánimo, energía, cosas buenas del día, notas y respuestas de tu revisión semanal', 'Con cuenta, solo si lo autorizas aparte', 'Mostrártelos en tus equipos, con tu progreso'],
        ['Qué autorizaste, cuándo y con qué texto', 'Al crear la cuenta y cada vez que lo cambias', 'Poder probar tu autorización, como pide la ley'],
        ['El enlace privado de tu calendario, la dirección de tu webhook y cuántos avisos salieron en el día', 'Con cuenta, si enciendes esos conectores', 'Mostrar tus fechas en tu calendario y avisar a tu automatización'],
        ['El permiso que das en Google Calendar, Outlook o Notion, guardado cifrado, y una marca de lo que ya se envió, sin su contenido', 'Con cuenta, si conectas esos servicios', 'Llevar tus fechas a tu calendario y tu revisión semanal a Notion'],
        ...(STORE ? [] : [
          ['La red o el anuncio desde el que abriste la app, sin nada que te identifique', 'Solo si vas a pagar en la versión web: viaja en el enlace y Hotmart la anota junto a la compra', 'Saber qué publicaciones sirven'],
          ['Correo de la compra, número de transacción, plan, valor, tipo de medio de pago, estado y fechas', 'Al comprar Plus en la versión web', 'Abrir Plus, atender devoluciones y cumplir deberes contables'],
        ]),
        ['Un número interno al azar o el de tu cuenta, el plan, la fecha en que vence y si se renueva', 'Al comprar Plus en App Store o Google Play', 'Abrir Plus y saber si sigue vigente'],
        ['La hora de tu recordatorio', 'Si enciendes los avisos en la app de iPhone o Android', 'Nada: los avisos los pone tu teléfono y no nos llega'],
        ['Dirección IP, tipo de navegador y hora de conexión', 'Al usar el sitio o la nube', 'Seguridad y funcionamiento. Los registran nuestros proveedores'],
        ['Tus estrellas, tu reseña, si permites mostrarla y la versión de la app', 'Con o sin cuenta, solo si calificas la app en la versión web y tocas Enviar', 'Mejorar la app y, solo si lo permites, mostrar tu reseña en este sitio sin tu nombre. No guardamos de quién es'],
        ['Lo que nos escribes', 'Al pedir ayuda', 'Responderte y dejar constancia'],
      ]} />
      {!STORE && <p>En la versión web, el pago lo haces en Hotmart. Si ya entraste a tu cuenta, el enlace lleva tu correo para que no tengas que escribirlo otra vez. No recibimos los datos de tu tarjeta, y el nombre, el documento, la dirección y el teléfono que Hotmart nos envía con cada venta se descartan al llegar, sin guardarlos.</p>}
      <p>{STORE ? 'El' : 'En la app de iPhone o Android, el'} pago lo haces en tu cuenta de App Store o Google Play. No recibimos tu tarjeta, tu nombre ni tu correo de la tienda.</p>
      <p>Ni la app ni este sitio usan cookies; si entras con Google o Apple, sus páginas pueden usar las suyas. La app guarda en tu dispositivo lo que necesita para funcionar sin internet.</p>
    </>
    )],
    ['sensibles', 'Datos sensibles: tú decides', (
    <>
      <p>Tu ánimo, tu energía, tus notas y lo que escribes al revisar tu semana pueden decir algo de tu salud o de tus creencias. La ley los llama datos sensibles y <strong>no estás obligado a entregarlos</strong>.</p>
      <ul>
        <li>Los pedimos aparte, con una casilla que nunca viene marcada. Si dices que no, la app funciona igual y se quedan solo en tu dispositivo.</li>
        <li>Si dices que sí, se guardan en tu cuenta con el único fin de mostrártelos a ti.</li>
        <li>Si conectas Notion, tu revisión semanal y los días que envíes viajan a tu Notion con tu ánimo, tu energía y tus respuestas. Te lo decimos antes de conectarlo, y no lo guardamos.</li>
        <li>Cambias de opinión cuando quieras en Más, Cuenta. Al retirar el permiso se borran de la nube en ese momento.</li>
      </ul>
    </>
    )],
    ['conteo', 'El conteo, sin saber quién eres', (
    <>
      <p>Para saber si la app sirve, contamos nosotros mismos, sin herramientas de terceros, cuántas veces al día pasa cada una de estas cosas:</p>
      <ul>
        <li>Alguien ve la página de ventas.</li>
        <li>Alguien abre la app por primera vez, marca su primera acción o vuelve otro día.</li>
        <li>Alguien ve Plus o toca el botón de comprar.</li>
      </ul>
      <p>Con cada una sabemos solo si alguien llegó desde Instagram, TikTok, Facebook, WhatsApp o uno de nuestros anuncios, sin identificar a nadie. No viaja tu nombre, tu correo, nada de lo que escribes ni un identificador tuyo o de tu dispositivo, y guardamos únicamente la suma de cada día. Como en cualquier visita por internet, el servidor recibe la dirección IP para responder; no la guardamos junto al conteo.</p>
      <p>Para no contarte dos veces el mismo día, tu navegador anota en tu dispositivo la fecha en que ya se contó. Esa nota no sale de ahí. No son cookies.</p>
    </>
    )],
    ['no', 'Lo que no hacemos', (
    <ul>
      <li>No vendemos ni alquilamos tus datos.</li>
      <li>No mostramos anuncios ni usamos rastreadores.</li>
      <li>No usamos lo que escribes para entrenar inteligencia artificial.</li>
      <li>No guardamos los movimientos de tu teléfono. El modo «Boca abajo» lee su posición solo mientras dura la sesión, y ese dato no sale de tu dispositivo.</li>
      <li>No tomamos decisiones automáticas que te afecten. Las sugerencias de la app se calculan en tu dispositivo.</li>
    </ul>
    )],
    ['terceros', 'Quién más interviene', (
    <>
      <Table heads={['Proveedor', 'Qué hace', 'Dónde']} rows={[
        ['Supabase', 'Guarda las cuentas y su contenido', 'Estados Unidos'],
        ['Resend', 'Envía los códigos de entrada', 'Estados Unidos'],
        ['Cloudflare', 'Aloja la versión web y nuestro sitio', 'Estados Unidos y su red mundial'],
        ['RevenueCat', 'En la app de iPhone y Android, confirma con la tienda si Plus está vigente. Recibe un número interno y tus compras de la app; nunca tu correo, tu nombre, lo que escribes ni un identificador de anuncios', 'Estados Unidos'],
        ...(STORE ? [] : [['Hotmart', 'Procesa la compra en la versión web, con su propia política de privacidad', 'Países Bajos, Brasil y otros países']]),
        ['App Store (Apple) y Google Play (Google)', 'Entregan la app y cobran lo que compres en ella, con su propia política de privacidad', 'Estados Unidos y otros países'],
        ['Google y Apple', 'Confirman quién eres, solo si eliges entrar con ellos y con su propia política de privacidad', 'Estados Unidos y otros países'],
        ['Google Calendar, Outlook (Microsoft) y Notion', 'Reciben lo que la app escribe en tu cuenta de cada uno, solo si los conectas y con su propia política de privacidad', 'Estados Unidos y otros países'],
      ]} />
      <p>Los cuatro primeros tratan los datos por encargo nuestro y solo para esas tareas. También podemos entregar información a una autoridad cuando la ley nos obligue.</p>
      <p>Como los servidores están fuera de Colombia, al crear tu cuenta autorizas que tus datos se guarden y se procesen en esos países para prestarte el servicio.</p>
    </>
    )],
    ['conectores', 'Conectores: lo que tú decides enviar', (
    <>
      <p>Los conectores están apagados hasta que los enciendes, y cada uno se apaga cuando quieras en Más, Conectores.</p>
      <ul>
        <li><strong>Google Calendar y Outlook:</strong> das el permiso en la página de cada uno y puedes quitarlo cuando quieras, aquí o allá. {APP_NAME} crea un calendario propio y escribe solo en él los títulos, los días y las horas de tus fechas importantes, tus tareas con día y tus metas con fecha. No lee tus otros calendarios. El permiso de Google alcanza únicamente ese calendario; el de Outlook es más amplio, porque Microsoft no ofrece uno más pequeño, y lo usamos solo para eso. Al desconectar, ese calendario se borra.</li>
        <li><strong>Notion:</strong> das el permiso en su página y eliges qué puede ver. {APP_NAME} crea ahí una página con tu revisión semanal y con los días que decidas enviar, incluidos tu ánimo, tu energía y tus respuestas. Ese texto pasa por nuestro servidor sin guardarse. No leemos el contenido de tus otras páginas. Al desconectar, lo que ya está en Notion se queda allá.</li>
        <li><strong>Enlace privado de calendario:</strong> crea un enlace secreto con los títulos, los días y las horas de tus fechas importantes, tus tareas con día y tus metas con fecha. Quien tenga el enlace puede verlos, así que compártelo con cuidado. Puedes cambiarlo o apagarlo, y el anterior deja de funcionar. La app de calendario donde lo agregues guarda su propia copia, con sus propias reglas.</li>
        <li><strong>Webhook:</strong> envía a la dirección que escribes el nombre de la acción o de la sesión que terminaste, los minutos y el día, o que guardaste el cierre. Nunca tu ánimo, tu energía, tus notas ni tus respuestas. No guardamos esos avisos, solo cuántos salieron en el día. Quien recibe la información en esa dirección responde por ella.</li>
        <li><strong>Archivos y enlaces</strong> (calendario de una sola fecha, Markdown, Anki, atajos): se crean en tu dispositivo y no pasan por nosotros.</li>
      </ul>
      <p>El uso y la transferencia de la información que {APP_NAME} recibe de las API de Google cumplen la <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Política de datos del usuario de los servicios API de Google</a>, incluidos sus requisitos de uso limitado.</p>
      <p>Al apagar un conector o borrar tu cuenta, su enlace, su dirección o su permiso se borran de nuestra nube. Si borras la cuenta sin desconectar antes, el calendario que creamos se queda en tu Google o en tu Outlook: allá lo borras tú.</p>
    </>
    )],
    ['acceso', 'Quién puede ver lo que guardas', (
    <p>Ninguna otra persona usuaria puede ver tu contenido, salvo lo que muestre el enlace de tu calendario si tú lo compartes y, en un «Enfoque en grupo», el nombre de tu planta y si sigues en el enfoque: los ven quienes tengan el código de esa sala. Quien administra {APP_NAME} tiene acceso técnico a la nube, como en casi cualquier app con cuenta, y solo lo usa para resolver un problema que reportes, proteger el servicio o cumplir la ley. El panel con el que atiende compras muestra tu correo, tu plan y los avisos de pago, no lo que escribes.</p>
    )],
    ['tiempo', 'Cuánto tiempo los guardamos', (
    <ul>
      <li><strong>Tu cuenta y su contenido:</strong> hasta que la borres. En Más, Cuenta, «Eliminar cuenta y todos mis datos», se eliminan de la nube en ese momento y, si dejas marcada la casilla, también de tu dispositivo.</li>
      <li><strong>Salas de «Enfoque en grupo»:</strong> se borran solas, con sus nombres, unas 24 horas después de abrirse.</li>
      {!STORE && <li><strong>Tu calificación:</strong> hasta que la borres, en Más, Calificar {APP_NAME}, desde el mismo dispositivo con que la enviaste.</li>}
      <li><strong>Datos de compra:</strong> mientras dure la suscripción y después el tiempo que exijan las normas contables y tributarias.</li>
      <li><strong>Registros técnicos:</strong> el plazo corto que aplique cada proveedor.</li>
      <li><strong>Mensajes de ayuda:</strong> mientras se atienden y el tiempo necesario para probar la respuesta.</li>
    </ul>
    )],
    ['derechos', 'Tus derechos', (
    <>
      <p>Puedes, gratis y en cualquier momento:</p>
      <ul>
        <li>Conocer, actualizar y corregir tus datos.</li>
        <li>Pedir prueba de la autorización que diste.</li>
        <li>Saber qué uso les hemos dado.</li>
        <li>Retirar tu autorización o pedir que los borremos, salvo que una ley o un contrato exija conservarlos. Lo sensible y la cuenta entera los borras tú en Más, Cuenta.</li>
        <li>Llevarte una copia: Más, Copia de seguridad.</li>
        <li>Presentar una queja ante la <Out to="https://www.sic.gov.co">Superintendencia de Industria y Comercio</Out>, después de habernos consultado o reclamado.</li>
      </ul>
      <p>Si vives en otro país, conservas además los derechos que te dé su ley.</p>
    </>
    )],
    ['ejercer', 'Cómo ejercerlos', (
    <>
      <p>Escribe a <Mail /> desde el correo de tu cuenta y cuéntanos qué necesitas. Si escribes por otra persona, incluye la prueba de que la representas.</p>
      <Table heads={['Trámite', 'Respondemos en', 'Si necesitamos más tiempo']} rows={[
        ['Consulta: qué datos tenemos', '10 días hábiles', 'Te avisamos el motivo y sumamos máximo 5 días hábiles'],
        ['Reclamo: corregir, borrar o retirar la autorización', '15 días hábiles', 'Te avisamos el motivo y sumamos máximo 8 días hábiles'],
      ]} />
      <p>Para borrar la cuenta no hace falta escribir: lo haces tú en la app.</p>
    </>
    )],
    ['menores', 'Menores de edad', (
    <p>Para crear una cuenta o comprar debes tener 18 años o más, y te pedimos confirmarlo. Si descubrimos la cuenta de un menor, la borramos. Si eres madre, padre o representante y crees que ocurrió, escríbenos.</p>
    )],
    ['seguridad', 'Cómo los protegemos', (
    <p>La conexión viaja cifrada, cada cuenta solo puede leer lo suyo y se entra con un código de un solo uso o con tu cuenta de Google o Apple, sin contraseñas nuestras que se puedan filtrar. Ningún sistema es infalible: si un incidente afecta tus datos, te avisamos y lo reportamos a la autoridad.</p>
    )],
    ['cambios', 'Cambios a esta política', (
    <p>Si cambiamos algo importante, te avisamos por correo o en la app antes de que empiece a regir. Si el cambio necesita tu autorización, te la pedimos. La base de datos existe mientras {APP_NAME} preste el servicio.</p>
    )],
    ],
};

const pesos = (n: number) => `COP $${n.toLocaleString('es-CO')}`;

export const TERMS: Doc = {
  title: 'Términos y condiciones',
  short: [
      STORE ? `Lo básico de ${APP_NAME} es gratis. El precio de Plus lo ves en la tienda, en tu moneda, antes de comprar.` : `Lo básico de ${APP_NAME} es gratis. En la versión web, Plus cuesta ${usd(PRICES.year)} al año o ${usd(PRICES.month)} al mes.`,
      'La suscripción se renueva sola. La cancelas cuando quieras, sin multas.',
      STORE ? 'Los reembolsos los decide la tienda donde compraste, con sus reglas y con lo que exija la ley.' : `Si compras en la versión web, tienes ${GUARANTEE_DAYS} días para pedir la devolución de tu primer pago.`,
      `${APP_NAME} ayuda a organizarte; no reemplaza a un profesional de la salud.`,
    ],
  sections: [
    ['quien', 'Con quién haces el acuerdo', (
    <>
      <Table heads={['Dato', 'Quién te vende y responde']} rows={[
        ['Vendedor de ' + APP_NAME, <Fact key="v" of="name" />],
        ['NIT o cédula', <Fact key="v" of="nit" />],
        ['Dirección para notificaciones', <Fact key="v" of="address" />],
        ['Ciudad', <><Fact of="city" />, Colombia</>],
        ['Teléfono', <Fact key="v" of="phone" />],
        ['Correo', <Mail key="v" />],
      ]} />
      <p>Al usar la app o comprar Plus aceptas estos términos y la <a href="privacidad.html">política de datos</a>. Si no estás de acuerdo, no la uses.</p>
    </>
    )],
    ['servicio', 'Qué es el servicio', (
    <>
      <p>{APP_NAME} es una app para organizar hábitos, tareas y metas. Funciona sin internet; la cuenta, la sincronización y el pago sí lo necesitan.</p>
      {STORE ? <p>Los avisos son opcionales, empiezan apagados y los pone tu teléfono.</p>
        : <p>La versión web se abre en un navegador actualizado y se puede instalar en el teléfono; no envía notificaciones. La app de iPhone y Android, si está disponible en tu país, se descarga de App Store o Google Play, y sus avisos son opcionales.</p>}
    </>
    )],
    ['cuenta', 'Tu cuenta', (
    <p>{STORE ? 'La cuenta es opcional. Hace falta para crear salas, usar los conectores y ver lo tuyo en otros equipos.' : 'La cuenta es opcional para usar lo gratis y necesaria para Plus en la versión web. En la app de iPhone y Android, Plus se puede comprar sin cuenta.'} Debes tener 18 años o más. Se entra con un código que llega a tu correo o con tu cuenta de Google o Apple, así que cuida el acceso a ellos. La cuenta es personal.</p>
    )],
    ['planes', 'Lo gratis y Plus', (
    <>
      <p><strong>Gratis:</strong> toda la pestaña Hoy con su cierre del día, el temporizador con todos sus modos, Respira, la apariencia, la cuenta con su sincronización y la copia de seguridad.</p>
      <p><strong>Plus:</strong> los demás módulos, descritos en la app, en Más, Plus. Podemos mejorarlos o cambiarlos, pero no quitar lo esencial de lo que pagaste durante un periodo ya cobrado.</p>
    </>
    )],
    ['precio', 'Precio, cobro y renovación', (
    <>
      {!STORE && <><p><strong>En la versión web:</strong></p><Table heads={['Plan', 'Precio', 'Se cobra']} rows={[
        ['Anual', usd(PRICES.year), 'Completo, una vez al año'],
        ['Mensual', usd(PRICES.month), 'Cada mes'],
      ]} />
      <ul>
        <li>En Colombia se puede pagar en pesos: {pesos(PRICES_COP.month)} al mes, {pesos(PRICES_COP.year)} al año o {pesos(PRICES_COP.founder)} el Pase Fundador.</li>
        <li>El pago lo procesa Hotmart, bajo sus <Out to="https://hotmart.com/es/legal/plazo-de-compra">condiciones de compra</Out>. Antes de confirmar ves el total en tu moneda y los impuestos que correspondan.</li>
        <li>Plus se abre cuando Hotmart confirma el pago, normalmente en minutos. Si pasaron 24 horas y no se abrió, escríbenos.</li>
        <li><strong>El Pase Fundador</strong> tiene {FOUNDER_SEATS} cupos: cuando se completan, deja de ofrecerse. Es un único pago, sin renovación, por el precio que ves antes de confirmar, y abre Plus mientras {APP_NAME} preste el servicio.</li>
      </ul>
      <p><strong>En la app de iPhone y Android:</strong></p></>}
      <ul>
        <li>El precio, en tu moneda y con impuestos, lo ves antes de confirmar. Lo cobra App Store o Google Play en tu cuenta de la tienda, bajo sus condiciones.</li>
        <li>Hay un plan anual y uno mensual. Plus se abre en cuanto la tienda confirma el pago, sin necesidad de una cuenta, y con «Restaurar compras» lo recuperas en otro teléfono con la misma cuenta de la tienda.</li>
      </ul>
      {!STORE && <p><strong>En todas:</strong></p>}
      <ul>
        <li><strong>Semana de regalo.</strong> Al tercer día con algo hecho puedes abrir 7 días de Plus una vez en tu dispositivo, sin medio de pago y sin cobro: termina sola. No incluye crear salas de grupo ni los conectores, y podemos cambiarla o dejar de ofrecerla.</li>
        <li><strong>La suscripción se renueva sola</strong> al final de cada periodo, por el mismo plazo, hasta que la canceles. No hay permanencia mínima.</li>
        <li>{STORE ? 'Si un cobro falla, la tienda te avisa y lo intenta otra vez.' : 'Si un cobro falla en la versión web, Plus sigue abierto 7 días mientras lo resuelves. En una tienda, el plazo lo pone ella.'}</li>
        <li>Si cambia el precio, {STORE ? 'la tienda te avisa antes de tu próxima renovación y, cuando la ley lo pide, te pregunta si aceptas.' : 'te avisamos por correo al menos 30 días antes de tu próxima renovación, para que decidas si sigues. Si compraste en una tienda, te avisa ella.'}</li>
      </ul>
    </>
    )],
    ['cancelar', 'Cancelar', (
    <p>{STORE ? <>Cancelas cuando quieras en Más, Plus, «Administrar suscripción», o en las suscripciones de tu cuenta de la tienda, al menos 24 horas antes de la renovación. Borrar la app o tu cuenta de {APP_NAME} no cancela la suscripción.</> : <>Si compraste en la versión web, cancelas cuando quieras desde <Out to="https://consumer.hotmart.com/purchase">tus compras en Hotmart</Out> o escribiéndonos. Si compraste en la app, cancelas en las suscripciones de tu cuenta de App Store o Google Play; borrar la app o tu cuenta de {APP_NAME} no la cancela.</>} No se hacen más cobros y Plus sigue abierto hasta el final del periodo pagado. Después, los módulos de Plus se esconden con lo que guardaste adentro, sin borrarlo.</p>
    )],
    ['devolucion', STORE ? 'Reembolsos y derecho de retracto' : 'Garantía y derecho de retracto', (
    <>
      <p><strong>{STORE ? 'Reembolsos.' : 'Compras en la app.'}</strong> Lo que compras en App Store o Google Play se reembolsa allá, porque ellas reciben el pago: en reportaproblem.apple.com o en tu cuenta de Google Play. Si no te responden, escríbenos y te ayudamos a pedirlo.</p>
      {!STORE && <p><strong>Garantía de {GUARANTEE_DAYS} días en la versión web.</strong> Puedes pedir la devolución completa de tu primer pago dentro de los {GUARANTEE_DAYS} días siguientes a la compra, sin explicar por qué y aunque ya hayas usado Plus. Pídela en Hotmart; si no la tramita, escríbenos dentro de ese plazo y la autorizamos.</p>}
      <p><strong>Retracto en Colombia.</strong> Si la ley te da derecho de retracto, tienes cinco días hábiles desde la compra para ejercerlo, y el dinero se devuelve en máximo 15 días calendario desde que lo pides con tus datos completos. {STORE ? 'Las reglas de la tienda se suman a ese derecho; no lo reemplazan.' : 'La garantía se suma a ese derecho; no lo reemplaza.'}</p>
      {!STORE && <p><strong>Renovaciones.</strong> La garantía no cubre los cobros de renovación. Si uno fue un error, escríbenos y lo revisamos.</p>}
      <p><strong>Reversión del pago.</strong> Si hubo fraude, no hiciste la compra o no recibiste lo pagado, puedes pedir la reversión: avísanos y avisa a tu banco dentro de los cinco días hábiles siguientes a enterarte.</p>
      <p>Con una devolución se cierra Plus. Lo que guardaste sigue en tu cuenta.</p>
    </>
    )],
    ['uso', 'Uso permitido', (
    <p>Puedes usar {APP_NAME} para tus asuntos personales y de trabajo. En las salas cada persona usa el nombre de una planta y no hay chat; si alguien las usa para molestar, sal de la sala y escríbenos. No puedes revender el acceso, intentar entrar a cuentas ajenas, sobrecargar el servicio ni copiar la app para ofrecerla como propia. Si ocurre algo así podemos suspender la cuenta, y te explicamos el motivo.</p>
    )],
    ['contenido', 'Lo tuyo y lo nuestro', (
    <p>Lo que escribes es tuyo; solo nos permites guardarlo y mostrártelo para prestar el servicio. El nombre, el diseño, los dibujos, los sonidos y el código de {APP_NAME} son nuestros o los usamos con licencia.</p>
    )],
    ['salud', 'No es un servicio de salud', (
    <p>{APP_NAME} no diagnostica ni trata nada, y sus gráficas no prueban causas. Si te sientes mal, busca a un profesional. En una emergencia, llama al número de emergencias de tu país; en Colombia, el 123.</p>
    )],
    ['disponible', 'Disponibilidad y cierre', (
    <>
      <p>Trabajamos para que la nube esté siempre disponible, pero puede haber pausas por mantenimiento o fallas de terceros. La app sigue funcionando en tu teléfono mientras tanto.</p>
      <p>Los conectores usan servicios que no controlamos, como tu calendario o tu automatización. Si ellos cambian o fallan, ese conector puede dejar de funcionar, y haremos lo posible por adaptarlo.</p>
      <p>Si decidimos cerrar {APP_NAME}, te avisamos con al menos 60 días, puedes descargar tu copia y devolvemos la parte del periodo pagado que no alcances a usar.</p>
    </>
    )],
    ['responsabilidad', 'Responsabilidad', (
    <p>Respondemos por la calidad de lo que vendemos como lo exige la ley de protección al consumidor, y nada en estos términos limita esos derechos. Fuera de eso, no respondemos por daños indirectos ni por decisiones tomadas a partir de la app. Te recomendamos guardar una copia de lo importante.</p>
    )],
    ['atencion', 'Peticiones, quejas y reclamos', (
    <p>Escribe a <Mail /> o llama al <Fact of="phone" />. Te damos un número de radicado con fecha y hora para seguir tu caso, y respondemos en máximo 15 días hábiles. Si no quedas conforme, puedes acudir a la <Out to="https://www.sic.gov.co">Superintendencia de Industria y Comercio</Out>.</p>
    )],
    ['ley', 'Ley aplicable y cambios', (
    <>
      <p>Estos términos se rigen por la ley de Colombia. Si compras desde otro país, conservas los derechos que tu ley de consumo no permite quitarte.</p>
      <p>Si cambiamos algo importante, te avisamos antes por correo o en la app. Los cambios no afectan un periodo que ya pagaste.</p>
    </>
    )],
    ],
};
