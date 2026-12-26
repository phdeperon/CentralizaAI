import { pastaDeAnotacoes } from '../../compartilhado/infraestrutura/caminhos.ts';
import { criarCerebro } from './aplicacao/casosDeUso.ts';
import { repositorioMarkdown } from './infraestrutura/repositorioMarkdown.ts';

export const cerebro = criarCerebro(repositorioMarkdown(pastaDeAnotacoes));
