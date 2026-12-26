import type { Data } from '../../../compartilhado/dominio/datas.ts';
import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';

/** Quanto havia na conta no fim do dia, como o banco mostrava. */
export type SaldoInformado = { centavos: number; data: Data };

/** Saldos impressos em um extrato importado, guardados para conferir com os lançamentos. */
export type Conferencia = { id: string; arquivo: string; de: Data; ate: Data; inicial: number; final: number };

/** Aceita o sinal de menos no começo, para contas no negativo. */
export function lerSaldo(texto: string): number {
  const limpo = texto.trim();
  return /^[-−]/.test(limpo) ? -lerReais(limpo.slice(1)) : lerReais(limpo);
}

/** Quanto falta (ou sobra) nos lançamentos do período para chegar ao saldo final do banco. Zero quando bate. */
export const diferencaDoExtrato = (c: Conferencia, resultadoDosLancamentos: number) => c.final - c.inicial - resultadoDosLancamentos;
