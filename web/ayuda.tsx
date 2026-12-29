import type { ReactNode } from 'react';
import { APP_NAME } from '../src/config/brand.ts';
import { es } from '../src/i18n/es.ts';
import { tienda } from '../src/i18n/tienda.ts';
import { APP_URL, Cabecera, Pie } from './partes.tsx';
import { Correo } from './sitio.tsx';

/** Las dos páginas que piden App Store y Google Play: dónde pedir ayuda y cómo borrar la cuenta sin tener la app instalada. */
const Hoja = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <>
    <Cabecera legal />
    <main className="legal">
      <h1>{titulo}</h1>
      {children}
    </main>
    <Pie />
  </>
);
const LaApp = () => (APP_URL ? <a href={`${APP_URL}/`}>{APP_URL.replace('https://', '')}</a> : <>la app</>);

export const Soporte = () => (
  <Hoja titulo="Soporte">
    <p>Escribe a <Correo /> y cuéntanos qué pasó y en qué teléfono. Te responde una persona, en español.</p>
    <p>No envíes contraseñas, códigos de entrada ni datos de tu tarjeta. Nunca te los vamos a pedir.</p>
    <h2>Pagué y Plus no se abrió</h2>
    <ul>
      <li><strong>En la app de iPhone o Android:</strong> abre Más, Plus y toca «{tienda.shop.restore}», con la misma cuenta de la tienda con la que pagaste.</li>
      <li><strong>En la web:</strong> entra a la app con el mismo correo de la compra. Suele tardar unos minutos.</li>
    </ul>
    <h2>Quiero cancelar mi suscripción</h2>
    <ul>
      <li><strong>iPhone:</strong> Ajustes, tu nombre, Suscripciones, {APP_NAME}.</li>
      <li><strong>Android:</strong> Google Play, tu foto, Pagos y suscripciones, Suscripciones, {APP_NAME}.</li>
      <li><strong>Web:</strong> en <a href="https://consumer.hotmart.com/purchase">tus compras de Hotmart</a>.</li>
    </ul>
    <p>Plus sigue abierto hasta el final de lo que ya pagaste.</p>
    <h2>Quiero que me devuelvan un pago</h2>
    <ul>
      <li><strong>iPhone:</strong> pídelo en <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>.</li>
      <li><strong>Android:</strong> pídelo en <a href="https://support.google.com/googleplay/workflow/9813244">la ayuda de Google Play</a>.</li>
      <li><strong>Web:</strong> pídelo en Hotmart, dentro del plazo de garantía. Está en los <a href="terminos.html#devolucion">términos</a>.</li>
    </ul>
    <h2>Lo que tenía en la web no aparece en la app</h2>
    <p>La app del teléfono y la página guardan lo tuyo por separado. Entra en las dos con la misma cuenta, en Más, Cuenta, y se junta solo. Si no quieres cuenta, usa Más, Copia de seguridad: guárdala en una y ábrela en la otra.</p>
    <h2>Quiero borrar mi cuenta</h2>
    <p>Lo haces tú en un minuto. Los pasos están en <a href="borrar-cuenta.html">Borrar mi cuenta</a>.</p>
    <h2>Alguien molesta en una sala de enfoque</h2>
    <p>Sal de la sala y escríbenos con el código y la hora. En las salas no hay chat, cada persona usa el nombre de una planta y todo se borra a las 24 horas.</p>
  </Hoja>
);

export const BorrarCuenta = () => (
  <Hoja titulo={`Borrar mi cuenta de ${APP_NAME}`}>
    <h2>En la app</h2>
    <ol>
      <li>Abre {APP_NAME} y entra a Más, Cuenta.</li>
      <li>Toca «{es.account.remove}».</li>
      <li>Deja marcada la casilla si también quieres borrar lo de ese teléfono.</li>
      <li>Toca «{es.account.removeYes}».</li>
    </ol>
    <h2>Si ya no tienes la app</h2>
    <p>Entra desde cualquier navegador a <LaApp /> con el mismo correo y sigue los mismos pasos. También puedes escribir a <Correo /> desde el correo de tu cuenta, con el asunto «Borrar mi cuenta»: la borramos en máximo 15 días hábiles y te avisamos.</p>
    <h2>Qué se borra</h2>
    <p>En ese momento, y para siempre: tu correo y tu forma de entrar, tus hábitos, tareas, metas, registros, notas, ánimo y energía, tus ajustes y tus conexiones con otros servicios.</p>
    <h2>Qué se conserva</h2>
    <ul>
      <li><strong>Los datos de una compra,</strong> el tiempo que exijan las normas contables y tributarias. Los de una tienda los guardan Apple o Google; los de la web, Hotmart y nosotros.</li>
      <li><strong>Los registros técnicos,</strong> el plazo corto de cada proveedor.</li>
      <li><strong>Lo que ya enviaste a otro servicio,</strong> como tu Google Calendar o tu Notion. Allá lo borras tú.</li>
    </ul>
    <h2>Antes de borrarla</h2>
    <p>Si pagas Plus, cancela primero la suscripción: borrar la cuenta no detiene el cobro. Los pasos están en <a href="soporte.html">Soporte</a>. Si quieres llevarte una copia, está en Más, Copia de seguridad.</p>
    <h2>Borrar solo una parte</h2>
    <p>No hace falta borrar la cuenta. En Más, Cuenta, puedes quitar el permiso para guardar tu ánimo, tu energía y tus notas, y se borran de la nube. Cada hábito, tarea o nota se borra desde la app. Si nunca creaste una cuenta, todo está solo en tu teléfono.</p>
    <p>Más detalles en la <a href="privacidad.html">política de datos</a>.</p>
  </Hoja>
);
