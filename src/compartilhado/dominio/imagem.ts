import { ErroDeValidacao } from './erros.ts';
import { normalizar } from './texto.ts';

export type Imagem = { tipo: 'image/png' | 'image/jpeg' | 'image/webp'; dados: Uint8Array };
/** Imagem encontrada pelo nome, já pronta para ser mostrada e enviada pelo formulário. */
export type Sugestao = { nome: string; imagem: string };
export interface Album { guardar(imagem: Imagem): string; excluir(id: string): void }

const LIMITE = 3 * 1024 * 1024;

/** O tipo vem dos primeiros bytes, e não do que foi declarado. */
export function identificar(dados: Uint8Array): Imagem {
  const comeca = (bytes: number[], em = 0) => bytes.every((b, i) => dados[em + i] === b);
  const tipo = comeca([0x89, 0x50, 0x4e, 0x47]) ? 'image/png'
    : comeca([0xff, 0xd8, 0xff]) ? 'image/jpeg'
    : comeca([0x52, 0x49, 0x46, 0x46]) && comeca([0x57, 0x45, 0x42, 0x50], 8) ? 'image/webp' : undefined;
  if (!tipo) throw new ErroDeValidacao('Use uma imagem PNG, JPG ou WebP.');
  if (dados.length > LIMITE) throw new ErroDeValidacao('A imagem é grande demais. Use uma de até 3 MB.');
  return { tipo, dados };
}

export function lerImagem(endereco: string): Imagem {
  const m = /^data:image\/[a-z+.-]+;base64,([A-Za-z0-9+/]+=*)$/.exec(endereco);
  if (!m) throw new ErroDeValidacao('A imagem não pôde ser lida. Escolha outra.');
  return identificar(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)));
}

export const REMOVER = 'remover';

/** O campo vem vazio quando nada mudou, com `remover` ou com a imagem nova. Devolve a referência que deve ficar gravada. */
export function trocarImagem(album: Album, atual: string | null, campo: string): string | null {
  if (!campo) return atual;
  const nova = campo === REMOVER ? null : album.guardar(lerImagem(campo));
  if (atual) album.excluir(atual);
  return nova;
}

// Palavras que aparecem em quase todo anúncio e não ajudam a dizer se é o produto certo.
const COMUNS = new Set(['a', 'app', 'de', 'do', 'da', 'e', 'eau', 'edp', 'edt', 'feminino', 'masculino', 'ml', 'o', 'perfume', 'parfum', 'the', 'toilette']);
const palavras = (texto: string) => normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
const proprias = (texto: string) => palavras(texto).filter((p) => !COMUNS.has(p) && !/^\d+ml$/.test(p));

/**
 * Mantém só os resultados com todas as palavras do nome, dos mais exatos aos mais distantes.
 * Com `aceitarParte`, "YouTube" também serve para "YouTube Premium".
 */
export function maisParecidos<T extends { nome: string }>(nome: string, achados: T[], aceitarParte = false): T[] {
  const busca = proprias(nome).length ? proprias(nome) : palavras(nome);
  if (!busca.length) return [];
  return achados.flatMap((item) => {
    const todas = palavras(item.nome);
    const titulo = proprias(item.nome.split(/[:–—]| - /)[0]);
    if (busca.every((p) => todas.includes(p))) return { item, distancia: proprias(item.nome).filter((p) => !busca.includes(p)).length };
    return aceitarParte && titulo.length && titulo.every((p) => busca.includes(p)) ? { item, distancia: 100 } : [];
  }).sort((a, b) => a.distancia - b.distancia).map(({ item }) => item);
}
