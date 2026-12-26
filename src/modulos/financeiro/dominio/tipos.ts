import type { Data } from '../../../compartilhado/dominio/datas.ts';

export type Conta = {
  id: string; descricao: string; centavos: number; vencimento: Data; categoria: string; pagaEm: Data | null;
  /** Une as parcelas da mesma compra. Fica vazio em conta sem parcelamento. */
  compra: string | null; parcela: number | null; parcelas: number | null;
};
export type Situacao = 'paga' | 'atrasada' | 'pendente';

export type TipoDeLancamento = 'entrada' | 'saida';
export type Lancamento = { id: string; tipo: TipoDeLancamento; descricao: string; centavos: number; data: Data; categoria: string };
export type Filtro = { de: Data; ate: Data; categoria?: string; tipo?: TipoDeLancamento };

export type Investimento = { id: string; nome: string; tipo: string; investido: number; atual: number; data: Data };
