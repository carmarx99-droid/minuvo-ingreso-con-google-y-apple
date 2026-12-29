import { PRICES } from '../src/config/plans.ts';
import { priceFacts, usd } from '../src/domain/index.ts';

export function cuentas(precios: { month: number; year: number } = PRICES) {
  const p = priceFacts(precios);
  return {
    mes: usd(precios.month),
    anio: usd(precios.year),
    doceMeses: usd(p.twelve),
    porcentaje: p.percent,
  };
}
