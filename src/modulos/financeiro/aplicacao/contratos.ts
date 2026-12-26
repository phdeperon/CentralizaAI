import type { Extrato, Proposta } from '../dominio/extrato.ts';
import type { Conferencia, SaldoInformado } from '../dominio/saldo.ts';
import type { Conta, Filtro, Investimento, Lancamento } from '../dominio/tipos.ts';

export interface Colecao<T extends { id: string }> {
  gravar(item: T): void;
  buscar(id: string): T | undefined;
  excluir(id: string): void;
}

export interface RepositorioFinanceiro {
  contas: Colecao<Conta> & { listar(): Conta[] };
  lancamentos: Colecao<Lancamento> & { listar(filtro: Filtro): Lancamento[]; categorias(): string[] };
  investimentos: Colecao<Investimento> & { listar(): Investimento[] };
  saldo: { ler(): SaldoInformado | undefined; gravar(saldo: SaldoInformado): void };
  conferencias: { gravar(c: Conferencia): void; listar(): Conferencia[]; excluir(id: string): void };
  extratos: Extratos;
  /** Ou tudo é gravado, ou nada é. */
  transacao<T>(fazer: () => T): T;
}

export type Dependencias = { repositorio: RepositorioFinanceiro; hoje: () => string; novoId: () => string };

export interface Extratos {
  gravar(extrato: Extrato, propostas: Proposta[]): void;
  listar(): (Extrato & { propostas: Proposta[] })[];
  proposta(id: string): Proposta | undefined;
  excluirProposta(id: string): void;
  excluir(id: string): void;
}

/** Quem lê o PDF devolve dados ainda não confiáveis: a conferência é das regras. */
export interface LeitorDeExtrato { ler(pdf: Uint8Array, categorias: string[]): Promise<unknown> }
export interface EscritorDeRelatorio { explicar(dados: unknown): Promise<string> }
