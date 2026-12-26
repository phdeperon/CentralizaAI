import os from 'node:os';
import path from 'node:path';

// O banco fica fora do projeto e do OneDrive: sincronizar um SQLite em uso pode corrompê-lo.
export const pastaDeDados = () => process.env.CENTRALIZA_DADOS ?? path.join(os.homedir(), 'CentralizaAI-dados');

const PASTA_DE_ANOTACOES = 'Minhas Anotações';

/** Fica na raiz do projeto, ignorada pelo Git, para aceitar arquivos .md colocados à mão. Com outra pasta de dados, vai junto dela. */
export function pastaDeAnotacoes(): string {
  if (process.env.CENTRALIZA_ANOTACOES) return process.env.CENTRALIZA_ANOTACOES;
  if (process.env.CENTRALIZA_DADOS) return path.join(process.env.CENTRALIZA_DADOS, PASTA_DE_ANOTACOES);
  return path.join(/* turbopackIgnore: true */ process.cwd(), PASTA_DE_ANOTACOES);
}
