import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { APP_NAME, APP_TAGLINE } from '../src/config/brand.ts';
import { BorrarCuenta, Soporte } from './ayuda.tsx';
import { DATOS, faltan, HUECOS, PROPIOS, type Datos } from './datos.ts';
import { Privacidad, Terminos } from './legal.tsx';
import { Venta } from './venta.tsx';

export type Pagina = { archivo: string; titulo: string; descripcion: string; guion?: string[]; cuerpo: ReactNode };

/** Un dato del negocio. Si todavía no está, su frase no se muestra (sitio.css); `legal.js` la completa al abrir con lo escrito en Administración. */
export function Dato({ de }: { de: keyof Datos }) {
  const valor = DATOS[de];
  return valor ? <span data-owner={de}>{valor}</span> : <mark className="falta" data-owner={de}>{HUECOS[de]}</mark>;
}
export const Correo = () => (DATOS.email ? <a href={`mailto:${DATOS.email}`}>{DATOS.email}</a> : <Dato de="email" />);

export const PAGINAS: Pagina[] = [
  { archivo: 'index.html', titulo: `${APP_NAME}: Hábitos sin culpa`, descripcion: 'Hábitos de 2 minutos para los días sin ganas. Sin culpa, anuncios ni rastreadores.', guion: ['demo.js', 'vida.js', 'pila.js', 'moneda.js'], cuerpo: <Venta /> },
  { archivo: 'privacidad.html', titulo: `Política de tratamiento de datos de ${APP_NAME}`, descripcion: `Qué datos usa ${APP_NAME}, para qué y cómo borrarlos.`, cuerpo: <Privacidad /> },
  { archivo: 'terminos.html', titulo: `Términos y condiciones de ${APP_NAME}`, descripcion: `Precio, renovación, cancelación y garantía de ${APP_NAME}.`, cuerpo: <Terminos /> },
  { archivo: 'soporte.html', titulo: `Soporte de ${APP_NAME}`, descripcion: `Dónde pedir ayuda con ${APP_NAME}, cómo cancelar y cómo recuperar una compra.`, cuerpo: <Soporte /> },
  { archivo: 'borrar-cuenta.html', titulo: `Borrar mi cuenta de ${APP_NAME}`, descripcion: `Cómo borrar tu cuenta de ${APP_NAME} y todos tus datos, y qué se conserva.`, cuerpo: <BorrarCuenta /> },
];

export function documento({ titulo, descripcion, guion, cuerpo }: Pagina): string {
  const borrador = faltan(DATOS).some((k) => PROPIOS.includes(k));
  return `<!DOCTYPE html>\n${renderToStaticMarkup(
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <title>{titulo}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={descripcion} />
        {borrador && <meta name="robots" content="noindex" />}
        <meta property="og:title" content={titulo} />
        <meta property="og:description" content={APP_TAGLINE} />
        {/* Lo que se ve al compartir el enlace por WhatsApp o en una red. */}
        {DATOS.site && <meta property="og:image" content={`https://${DATOS.site}/img/compartir.jpg`} />}
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" href="icono.png" />
        <link rel="apple-touch-icon" href="icono.png" />
        <link rel="stylesheet" href="sitio.css" />
      </head>
      <body>
        {cuerpo}
        <script src="legal.js" defer />
        {guion?.map((g) => <script key={g} src={g} defer />)}
      </body>
    </html>,
  )}\n`;
}
