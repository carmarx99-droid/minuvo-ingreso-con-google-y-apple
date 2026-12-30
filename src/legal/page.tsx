import { renderToStaticMarkup } from 'react-dom/server';
import { APP_NAME } from '../config/brand.ts';
import { ownerGaps, type Owner } from '../domain/launch.ts';
import { DocBody, Facts, PRIVACY, TERMS, type Doc } from './documents.tsx';

/** Solo se usa al compilar: vite.config.ts escribe con esto las dos páginas públicas. */
export const PAGES: Record<string, Doc> = { 'privacidad.html': PRIVACY, 'terminos.html': TERMS };

/** `fill.js` completa los datos del responsable con lo escrito en Administración, así que cambiarlos no obliga a subir otra versión. */
export const legalPage = (doc: Doc, owner: Owner): string => `<!DOCTYPE html>\n${renderToStaticMarkup(
  <html lang="es">
    <head>
      <meta charSet="utf-8" />
      <title>{`${doc.title}. ${APP_NAME}`}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <link rel="icon" href="icons/icon-192.png" />
      <link rel="stylesheet" href="legal.css" />
      <script src="legal.js" defer />
    </head>
    <body>
      <header><a href="./">{APP_NAME}</a><nav aria-label="Legal"><a href="privacidad.html">Política de datos</a><a href="terminos.html">Términos</a></nav></header>
      <main className="legal">
        <h1>{doc.title}</h1>
        <Facts value={{ owner, gap: () => 'por completar' }}><DocBody doc={doc} /></Facts>
      </main>
    </body>
  </html>,
)}\n`.replace('<main class="legal">', `<main class="legal"${ownerGaps(owner).length ? ' data-gaps' : ''}>`);

/** La página de «no existe». Sin ella, Cloudflare Pages contesta la portada a cualquier dirección inventada, como si existiera. Las rutas van desde la raíz porque se abre en cualquier carpeta. */
export const notFoundPage = (css: string): string => `<!DOCTYPE html>\n${renderToStaticMarkup(
  <html lang="es">
    <head>
      <meta charSet="utf-8" />
      <title>{`Aquí no hay nada. ${APP_NAME}`}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="robots" content="noindex" />
      <link rel="stylesheet" href={css} />
    </head>
    <body>
      <main className="legal">
        <h1>Aquí no hay nada</h1>
        <p>Esa dirección no existe.</p>
        <p><a href="/">Volver al inicio</a></p>
      </main>
    </body>
  </html>,
)}\n`;
