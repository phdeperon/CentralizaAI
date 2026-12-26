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
}

export type Dependencias = { repositorio: RepositorioFinanceiro; hoje: () => string; novoId: () => string };
