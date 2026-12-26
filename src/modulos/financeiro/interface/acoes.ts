'use server';
import { campo, consultar, executar } from '../../../compartilhado/interface/acao.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import type { Sugestao } from '../../../compartilhado/dominio/imagem.ts';
import { lerTexto } from '../../../compartilhado/dominio/texto.ts';
import type { Confirmacao } from '../aplicacao/extratos.ts';
import { buscarLogos, extratos, financeiro, relatorios } from '../composicao.ts';

const id = (d: FormData) => campo(d, 'id') || undefined;

export async function salvarConta(d: FormData) {
  return executar(() => financeiro.salvarConta({
    id: id(d), descricao: campo(d, 'descricao'), valor: campo(d, 'valor'), vencimento: campo(d, 'vencimento'), categoria: campo(d, 'categoria'), parcelas: campo(d, 'parcelas'),
  }));
}
export async function marcarConta(d: FormData) {
  await executar(() => financeiro.marcarConta(campo(d, 'id'), campo(d, 'paga') === 'sim'));
}
export async function excluirConta(d: FormData) {
  return executar(() => financeiro.excluirConta(campo(d, 'id'), campo(d, 'quais') === 'abertas'));
}

export async function salvarLancamento(d: FormData) {
  return executar(() => financeiro.salvarLancamento({
    id: id(d), tipo: campo(d, 'tipo'), descricao: campo(d, 'descricao'), valor: campo(d, 'valor'), data: campo(d, 'data'), categoria: campo(d, 'categoria'),
  }));
}
export async function excluirLancamento(d: FormData) {
  return executar(() => financeiro.excluirLancamento(campo(d, 'id')));
}

export async function informarSaldo(d: FormData) {
  return executar(() => financeiro.informarSaldo({ valor: campo(d, 'valor'), data: campo(d, 'data') }));
}

export async function salvarInvestimento(d: FormData) {
  return executar(() => financeiro.salvarInvestimento({
    id: id(d), nome: campo(d, 'nome'), tipo: campo(d, 'tipo'), investido: campo(d, 'investido'), atual: campo(d, 'atual'), data: campo(d, 'data'),
  }));
}
export async function excluirInvestimento(d: FormData) {
  return executar(() => financeiro.excluirInvestimento(campo(d, 'id')));
}

export async function salvarAssinatura(d: FormData) {
  return executar(() => financeiro.salvarAssinatura({
    id: id(d), nome: campo(d, 'nome'), preco: campo(d, 'preco'), renovacao: campo(d, 'renovacao'), ciclo: campo(d, 'ciclo'), imagem: campo(d, 'imagem'),
  }));
}
export async function excluirAssinatura(d: FormData) {
  return executar(() => financeiro.excluirAssinatura(campo(d, 'id')));
}
export async function buscarLogoDaAssinatura(nome: string) {
  return consultar<{ sugestoes?: Sugestao[] }>(async () => ({ sugestoes: await buscarLogos(lerTexto(String(nome), 'nome')) }));
}

export async function importarExtrato(d: FormData) {
  return executar(async () => {
    const pdf = d.get('pdf');
    if (campo(d, 'autorizo') !== 'sim') throw new ErroDeValidacao('Autorize o envio antes de continuar.');
    if (!(pdf instanceof File)) throw new ErroDeValidacao('Escolha um arquivo PDF.');
    await extratos.importar(pdf.name, new Uint8Array(await pdf.arrayBuffer()));
  });
}
export async function confirmarPropostas(itens: Confirmacao[]) {
  return executar(() => extratos.confirmar(itens.map((i) => ({
    id: String(i.id), tipo: String(i.tipo), descricao: String(i.descricao), valor: String(i.valor), data: String(i.data), categoria: String(i.categoria),
  }))));
}
export async function descartarProposta(d: FormData) {
  return executar(() => extratos.descartarProposta(campo(d, 'id')));
}
export async function descartarExtrato(d: FormData) {
  return executar(() => extratos.descartar(campo(d, 'id')));
}
export async function explicarRelatorio(mes: string) {
  return executar<{ texto?: string }>(async () => ({ texto: await relatorios.explicar(String(mes)) }));
}
