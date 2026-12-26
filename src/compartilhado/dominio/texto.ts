import { ErroDeValidacao } from './erros.ts';

/** Sem acentos e em minúsculas, para comparar textos digitados de formas diferentes. */
export const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function lerTexto(valor: string, nome: string): string {
  const limpo = valor.trim();
  if (!limpo) throw new ErroDeValidacao(`Preencha o campo ${nome}.`);
  if (limpo.length > 120) throw new ErroDeValidacao(`O campo ${nome} aceita até 120 caracteres.`);
  return limpo;
}
