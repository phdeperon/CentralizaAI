import { nomeDoMes, type Data } from '../../../compartilhado/dominio/datas.ts';

export const mesPorExtenso = (data: Data) => `${nomeDoMes(data)} de ${data.slice(0, 4)}`;
