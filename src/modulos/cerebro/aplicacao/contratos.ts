import type { Arquivo } from '../dominio/anotacao.ts';

export interface RepositorioDeAnotacoes {
  listar(): Arquivo[];
  pastas(): string[];
  ler(caminho: string): Arquivo | undefined;
  /** Grava e devolve a nova versão. */
  gravar(caminho: string, texto: string): number;
  mover(de: string, para: string): void;
  /** Tira a anotação do app sem apagá-la de vez. */
  descartar(caminho: string): void;
  criarPasta(pasta: string): void;
  excluirPasta(pasta: string): void;
}
