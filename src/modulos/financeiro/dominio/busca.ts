import { normalizar } from '../../../compartilhado/dominio/texto.ts';

/** Mantém os itens cuja descrição tem todas as palavras buscadas, em qualquer ordem. */
export function buscarPorDescricao<T extends { descricao: string }>(itens: T[], busca: string): T[] {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  return palavras.length ? itens.filter((i) => { const d = normalizar(i.descricao); return palavras.every((p) => d.includes(p)); }) : itens;
}
