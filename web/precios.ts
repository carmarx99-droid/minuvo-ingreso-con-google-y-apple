import { PRICES } from '../src/config/plans.ts';
import { priceFacts, usd } from '../src/domain/index.ts';

export function cuentas(precios: { month: number; year: number } = PRICES) {
  const p = priceFacts(precios);
  return {
    mes: usd(precios.month),
    anio: usd(precios.year),
    doceMeses: usd(p.twelve),
    ahorro: usd(p.saved),
    porcentaje: p.percent,
    equivaleMes: usd(p.perMonth),
    centavosDia: Math.round(p.perDay * 100),
    barra: Math.round(p.share * 100),
  };
}
