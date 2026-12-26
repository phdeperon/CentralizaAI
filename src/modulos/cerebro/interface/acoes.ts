'use server';
import { gravarPreferencia } from '../../../compartilhado/infraestrutura/preferencias.ts';
import { campo, executar } from '../../../compartilhado/interface/acao.ts';
import { cerebro } from '../composicao.ts';
import { lerPapel } from './papel.ts';

const endereco = (caminho: string) => `/cerebro?nota=${encodeURIComponent(caminho)}`;

export async function criarAnotacao(d: FormData) {
  return executar(() => ({ ir: endereco(cerebro.criar(campo(d, 'nome'), campo(d, 'pasta'))) }));
}
export async function renomearAnotacao(d: FormData) {
  return executar(() => ({ ir: endereco(cerebro.renomear(campo(d, 'caminho'), campo(d, 'nome'), campo(d, 'pasta'))) }));
}
export async function excluirAnotacao(d: FormData) {
  return executar(() => { cerebro.excluir(campo(d, 'caminho')); return { ir: '/cerebro' }; });
}
export async function criarPasta(d: FormData) {
  return executar(() => cerebro.criarPasta(campo(d, 'nome')));
}
export async function excluirPasta(d: FormData) {
  return executar(() => { cerebro.excluirPasta(campo(d, 'pasta')); return { ir: '/cerebro' }; });
}
export async function salvarAnotacao(caminho: string, texto: string, versao: number) {
  return executar<{ versao?: number }>(() => ({ versao: cerebro.salvar(String(caminho), String(texto), Number(versao)) }));
}
export async function salvarPapel(valor: string) {
  return executar(() => { const p = lerPapel(String(valor)); gravarPreferencia('papel', `${p.fonte}:${p.tamanho}`); });
}
