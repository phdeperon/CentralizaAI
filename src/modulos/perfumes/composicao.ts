import { randomUUID } from 'node:crypto';
import { banco } from '../../compartilhado/infraestrutura/banco.ts';
import { buscaDeImagens } from '../../compartilhado/infraestrutura/buscaDeImagens.ts';
import { album } from '../../compartilhado/infraestrutura/imagens.ts';
import { criarPerfumes } from './aplicacao/casosDeUso.ts';
import { repositorioSqlite } from './infraestrutura/repositorioSqlite.ts';

export const perfumes = criarPerfumes({ repositorio: repositorioSqlite(banco), album, novoId: randomUUID });
export const buscarFotos = buscaDeImagens.perfumes;
