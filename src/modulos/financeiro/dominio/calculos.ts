import { somarDias, type Data } from '../../../compartilhado/dominio/datas.ts';
import type { Conta, Investimento, Lancamento, Situacao } from './tipos.ts';

export const DIAS_DE_AVISO = 7;

// A situação é calculada, não gravada: uma conta vira atrasada sozinha quando o dia passa.
export function situacao(conta: Conta, hoje: Data): Situacao {
  if (conta.pagaEm) return 'paga';
  return conta.vencimento < hoje ? 'atrasada' : 'pendente';
}

export const venceLogo = (conta: Conta, hoje: Data) =>
  situacao(conta, hoje) === 'pendente' && conta.vencimento <= somarDias(hoje, DIAS_DE_AVISO);

export const somar = (valores: number[]) => valores.reduce((total, v) => total + v, 0);

export function resumir(lancamentos: Lancamento[]) {
  const entradas = somar(lancamentos.filter((l) => l.tipo === 'entrada').map((l) => l.centavos));
  const saidas = somar(lancamentos.filter((l) => l.tipo === 'saida').map((l) => l.centavos));
  return { entradas, saidas, saldo: entradas - saidas };
}

export function resumirInvestimentos(investimentos: Investimento[]) {
  const investido = somar(investimentos.map((i) => i.investido));
  const atual = somar(investimentos.map((i) => i.atual));
  const tipos = new Map<string, number>();
  for (const i of investimentos) tipos.set(i.tipo, (tipos.get(i.tipo) ?? 0) + i.atual);
  const distribuicao = [...tipos]
    .map(([tipo, centavos]) => ({ tipo, centavos, percentual: atual ? (centavos / atual) * 100 : 0 }))
    .sort((a, b) => b.centavos - a.centavos);
  return { investido, atual, diferenca: atual - investido, distribuicao };
}
