import { PRICES, PRICES_COP } from '../src/config/plans.ts';
import { priceFacts, usd } from '../src/domain/index.ts';

const pesos = (n: number) => '$' + n.toLocaleString('es-CO');
/** Con un decimal y hacia abajo: nunca prometer de más. */
const ahorro = ({ month, year }: { month: number; year: number }) => Math.floor((1 - year / (month * 12)) * 1000) / 10;

export function cuentas(precios: { month: number; year: number } = PRICES) {
  const p = priceFacts(precios);
  const ahorrado = Math.round((p.twelve - precios.year) * 100) / 100;
  return {
    mes: usd(precios.month),
    anio: usd(precios.year),
    doceMeses: usd(p.twelve),
    porcentaje: p.percent,
    alMes: usd(Math.round((precios.year / 12) * 100) / 100),
    ahorrado: usd(ahorrado),
    /** Cuántos meses sueltos valdría lo ahorrado, completos. */
    mesesGratis: Math.floor(ahorrado / precios.month),
  };
}

export const enPesos = (precios: { month: number; year: number; founder: number } = PRICES_COP) => ({
  mes: pesos(precios.month),
  anio: pesos(precios.year),
  doceMeses: pesos(precios.month * 12),
  porcentaje: ahorro(precios).toLocaleString('es-CO'),
  fundador: pesos(precios.founder),
});
