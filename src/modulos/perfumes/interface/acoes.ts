'use server';
import type { Sugestao } from '../../../compartilhado/dominio/imagem.ts';
import { lerTexto } from '../../../compartilhado/dominio/texto.ts';
import { campo, consultar, executar } from '../../../compartilhado/interface/acao.ts';
import { buscarFotos, perfumes } from '../composicao.ts';

export async function salvarPerfume(d: FormData) {
  return executar(() => perfumes.salvar({ id: campo(d, 'id') || undefined, nome: campo(d, 'nome'), preco: campo(d, 'preco'), imagem: campo(d, 'imagem') }));
}
export async function excluirPerfume(d: FormData) {
  return executar(() => perfumes.excluir(campo(d, 'id')));
}
export async function buscarFotoDoPerfume(nome: string) {
  return consultar<{ sugestoes?: Sugestao[] }>(async () => ({ sugestoes: await buscarFotos(lerTexto(String(nome), 'nome')) }));
}
