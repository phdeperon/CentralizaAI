'use server';
import { campo, executar } from '../../../compartilhado/interface/acao.ts';
import { financeiro } from '../composicao.ts';

const id = (d: FormData) => campo(d, 'id') || undefined;

export async function salvarConta(d: FormData) {
  return executar(() => financeiro.salvarConta({
    id: id(d), descricao: campo(d, 'descricao'), valor: campo(d, 'valor'), vencimento: campo(d, 'vencimento'), categoria: campo(d, 'categoria'),
  }));
}
export async function marcarConta(d: FormData) {
  await executar(() => financeiro.marcarConta(campo(d, 'id'), campo(d, 'paga') === 'sim'));
}
export async function excluirConta(d: FormData) {
  return executar(() => financeiro.excluirConta(campo(d, 'id')));
}

export async function salvarLancamento(d: FormData) {
  return executar(() => financeiro.salvarLancamento({
    id: id(d), tipo: campo(d, 'tipo'), descricao: campo(d, 'descricao'), valor: campo(d, 'valor'), data: campo(d, 'data'), categoria: campo(d, 'categoria'),
  }));
}
export async function excluirLancamento(d: FormData) {
  return executar(() => financeiro.excluirLancamento(campo(d, 'id')));
}

export async function salvarInvestimento(d: FormData) {
  return executar(() => financeiro.salvarInvestimento({
    id: id(d), nome: campo(d, 'nome'), tipo: campo(d, 'tipo'), investido: campo(d, 'investido'), atual: campo(d, 'atual'), data: campo(d, 'data'),
  }));
}
export async function excluirInvestimento(d: FormData) {
  return executar(() => financeiro.excluirInvestimento(campo(d, 'id')));
}
