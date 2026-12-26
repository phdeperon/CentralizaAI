import { randomUUID } from 'node:crypto';
import { paraData } from '../../compartilhado/dominio/datas.ts';
import { banco } from '../../compartilhado/infraestrutura/banco.ts';
import { criarFinanceiro } from './aplicacao/casosDeUso.ts';
import { repositorioSqlite } from './infraestrutura/repositorioSqlite.ts';

export const financeiro = criarFinanceiro({
  repositorio: repositorioSqlite(banco),
  hoje: () => paraData(new Date()),
  novoId: randomUUID,
});
