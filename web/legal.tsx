import { DocBody, Facts, PRIVACY, TERMS, type Doc } from '../src/legal/documents.tsx';
import { DUENO, HUECOS } from './datos.ts';
import { Cabecera, Pie } from './partes.tsx';

/** El texto es el mismo que muestra la app: está en src/legal/documents.tsx. */
const Hoja = ({ doc }: { doc: Doc }) => (
  <>
    <Cabecera legal />
    <main className="legal">
      <h1>{doc.title}</h1>
      <Facts value={{ owner: DUENO, gap: (k) => HUECOS[k] }}><DocBody doc={doc} /></Facts>
    </main>
    <Pie />
  </>
);
export const Privacidad = () => <Hoja doc={PRIVACY} />;
export const Terminos = () => <Hoja doc={TERMS} />;
