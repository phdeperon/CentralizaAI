import { somarMesesNaData, type Data } from '../../../compartilhado/dominio/datas.ts';
import { somar } from './calculos.ts';

export type Ciclo = 'mensal' | 'anual';
/** `renovacao` é a data informada. As seguintes são calculadas a partir dela. */
export type Assinatura = { id: string; nome: string; centavos: number; renovacao: Data; ciclo: Ciclo; imagem: string | null };

/** A primeira renovação de hoje em diante. Parte sempre da data informada, para o dia 31 não virar 28 para sempre. */
export function proximaRenovacao({ renovacao, ciclo }: Pick<Assinatura, 'renovacao' | 'ciclo'>, hoje: Data): Data {
  if (renovacao >= hoje) return renovacao;
  const passo = ciclo === 'anual' ? 12 : 1;
  const meses = (Number(hoje.slice(0, 4)) - Number(renovacao.slice(0, 4))) * 12 + Number(hoje.slice(5, 7)) - Number(renovacao.slice(5, 7));
  let vezes = Math.floor(meses / passo);
  while (somarMesesNaData(renovacao, vezes * passo) < hoje) vezes++;
  return somarMesesNaData(renovacao, vezes * passo);
}

export function custoDasAssinaturas(assinaturas: Pick<Assinatura, 'centavos' | 'ciclo'>[]) {
  const porAno = somar(assinaturas.map((a) => a.centavos * (a.ciclo === 'anual' ? 1 : 12)));
  return { porMes: Math.round(porAno / 12), porAno };
}
