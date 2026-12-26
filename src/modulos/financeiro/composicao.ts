import { randomUUID } from 'node:crypto';
import { paraData } from '../../compartilhado/dominio/datas.ts';
import { banco } from '../../compartilhado/infraestrutura/banco.ts';
import { buscaDeImagens } from '../../compartilhado/infraestrutura/buscaDeImagens.ts';
import { album } from '../../compartilhado/infraestrutura/imagens.ts';
import { criarFinanceiro } from './aplicacao/casosDeUso.ts';
import { criarExtratos } from './aplicacao/extratos.ts';
import { criarRelatorios } from './aplicacao/relatorios.ts';
import { criarGemini, lerChave, arquivoDaChave } from './infraestrutura/gemini.ts';
import { repositorioSqlite } from './infraestrutura/repositorioSqlite.ts';

const dependencias = { repositorio: repositorioSqlite(banco), album, hoje: () => paraData(new Date()), novoId: randomUUID };
const gemini = criarGemini();

export const financeiro = criarFinanceiro(dependencias);
export const extratos = criarExtratos({
  ...dependencias, leitor: gemini,
  categorias: () => financeiro.sugestoesDeCategoria(),
  salvarLancamento: (d) => financeiro.salvarLancamento(d),
});
export const relatorios = criarRelatorios({ ...dependencias, escritor: gemini });
export const buscarLogos = buscaDeImagens.aplicativos;
export const ia = { configurada: () => lerChave() !== undefined, arquivoDaChave };
