import { APP_NAME } from '../src/config/brand.ts';
import { DATOS } from './datos.ts';
import { Correo, Dato } from './sitio.tsx';

export const APP_URL = DATOS.site ? `https://app.${DATOS.site}` : null;

/** Un botón que lleva afuera. Sin dirección todavía, se ve apagado y dice qué falta. */
export function Ir({ a, tipo, children, falta }: { a: string | null; tipo: 'flor' | 'campo' | 'linea'; children: string; falta: string }) {
  return a
    ? <a className="ir" data-tipo={tipo} href={a}>{children}</a>
    : <span className="ir-falta"><a className="ir" data-tipo={tipo} role="link" aria-disabled="true">{children}</a><mark className="falta">{falta}</mark></span>;
}
/** El único llamado principal de la página, siempre con las mismas palabras. */
export const Empezar = ({ texto = 'Probar 2 minutos gratis' }: { texto?: string }) => <Ir a={APP_URL} tipo="flor" falta="falta tu dominio">{texto}</Ir>;

export const Cabecera = ({ legal }: { legal?: boolean }) => (
  <header className="cabecera campo" data-legal={legal || undefined}>
   <div className="ancho">
    <a className="marca" href="index.html">{APP_NAME}</a>
    <nav aria-label="Principal">
      <a href="index.html#como">Cómo funciona</a>
      <a href="index.html#salas">Salas</a>
      <a href="index.html#precios">Precios</a>
    </nav>
    <Empezar texto="Probar gratis" />
   </div>
  </header>
);

export const Pie = () => (
  <footer className="pie">
    <div className="ancho">
      <nav aria-label="Legal">
        <a href="privacidad.html">Privacidad</a>
        <a href="terminos.html">Términos</a>
        <a href="soporte.html">Soporte</a>
        <a href="borrar-cuenta.html">Borrar mi cuenta</a>
        <a href="https://consumer.hotmart.com/purchase">Administrar mi compra</a>
        <a href="https://www.sic.gov.co">Superintendencia de Industria y Comercio</a>
      </nav>
      <address>
        {/* Aquí, solo la marca. Los datos de quien vende van completos en Términos, donde la ley pide que estén a mano. */}
        <p>{APP_NAME}, hecho en Colombia.</p>
        <p>Escríbenos a <Correo />.</p>
        <p>Teléfono: <Dato de="phone" />.</p>
        <p><a href="terminos.html#quien">Datos legales del vendedor</a></p>
      </address>
    </div>
  </footer>
);
