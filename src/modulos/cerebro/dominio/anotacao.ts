import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';

export type Arquivo = { caminho: string; texto: string; versao: number };
export type Anotacao = Arquivo & { titulo: string; pasta: string; tags: string[]; links: string[] };

/** Ignora maiúsculas e acentos, para que "calendario" encontre "Calendário". */
export const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const extrairLinks = (texto: string) =>
  [...new Set([...texto.matchAll(/\[\[([^\[\]|\n]+)(?:\|[^\[\]\n]*)?\]\]/g)].map((m) => m[1].trim()))];

export const extrairTags = (texto: string) =>
  [...new Set([...texto.matchAll(/(?<=^|\s)#([\p{L}\p{N}_-]*\p{L}[\p{L}\p{N}_-]*)/gu)].map((m) => m[1].toLowerCase()))];

export function interpretar(arquivo: Arquivo): Anotacao {
  const partes = arquivo.caminho.split('/');
  const titulo = partes.pop()!.replace(/\.md$/i, '');
  return { ...arquivo, titulo, pasta: partes.join('/'), tags: extrairTags(arquivo.texto), links: extrairLinks(arquivo.texto) };
}

export function trocarLink(texto: string, antigo: string, novo: string): string {
  return texto.replace(/\[\[([^\[\]|\n]+)(\|[^\[\]\n]*)?\]\]/g, (tudo, nome: string, apelido = '') =>
    normalizar(nome.trim()) === normalizar(antigo) ? `[[${novo}${apelido}]]` : tudo);
}

/** Aceita só nomes que funcionam como arquivo no Windows e dentro de [[links]]. */
export function validarNome(nome: string): string {
  const limpo = nome.trim();
  if (!limpo) throw new ErroDeValidacao('Escreva um nome.');
  if (limpo.length > 100) throw new ErroDeValidacao('O nome aceita até 100 caracteres.');
  if (/[\\/:*?"<>|#^\[\]\x00-\x1f]/.test(limpo)) throw new ErroDeValidacao('O nome não pode ter \\ / : * ? " < > | # ^ [ ]');
  if (/^\.|\.$/.test(limpo) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(limpo)) throw new ErroDeValidacao('Escolha outro nome.');
  return limpo;
}

export function resumo(texto: string): string {
  const linha = texto.split('\n').map((l) => l.replace(/^#+\s+|^[-*]\s+|\*\*|\[\[|\]\]/g, '').trim()).find(Boolean) ?? '';
  return linha.length > 90 ? `${linha.slice(0, 90).trimEnd()}…` : linha;
}
