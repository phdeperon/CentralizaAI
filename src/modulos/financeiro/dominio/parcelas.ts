import { somarMesesNaData, type Data } from '../../../compartilhado/dominio/datas.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';

export const MAXIMO_DE_PARCELAS = 12;
export type Parcela = { numero: number; centavos: number; vencimento: Data };

/**
 * Divide o total em parcelas mensais, sem juros. Os centavos que sobram da divisão vão
 * um a um para as primeiras, e a soma é sempre igual ao total.
 */
export function dividirEmParcelas(total: number, quantidade: number, primeira: Data): Parcela[] {
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAXIMO_DE_PARCELAS) {
    throw new ErroDeValidacao(`Escolha de 1 a ${MAXIMO_DE_PARCELAS} parcelas.`);
  }
  if (total < quantidade) throw new ErroDeValidacao('O valor é baixo demais para tantas parcelas.');
  const base = Math.floor(total / quantidade);
  const sobra = total % quantidade;
  return Array.from({ length: quantidade }, (_, i) => ({
    numero: i + 1, centavos: base + (i < sobra ? 1 : 0), vencimento: somarMesesNaData(primeira, i),
  }));
}
