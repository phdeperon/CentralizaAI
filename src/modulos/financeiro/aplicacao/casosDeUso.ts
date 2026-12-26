import { lerData } from '../../../compartilhado/dominio/datas.ts';
import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { resumir, resumirInvestimentos, situacao, somar, venceLogo } from '../dominio/calculos.ts';
import type { Filtro } from '../dominio/tipos.ts';
import type { Colecao, Dependencias } from './contratos.ts';

const CATEGORIAS = ['Alimentação', 'Casa', 'Educação', 'Lazer', 'Mercado', 'Outros', 'Saúde', 'Trabalho', 'Transporte'];

function texto(valor: string, nome: string): string {
  const limpo = valor.trim();
  if (!limpo) throw new ErroDeValidacao(`Preencha o campo ${nome}.`);
  if (limpo.length > 120) throw new ErroDeValidacao(`O campo ${nome} aceita até 120 caracteres.`);
  return limpo;
}

function valor(campo: string): number {
  const centavos = lerReais(campo);
  if (centavos === 0) throw new ErroDeValidacao('O valor precisa ser maior que zero.');
  return centavos;
}

function existente<T extends { id: string }>(colecao: Colecao<T>, id: string): T {
  const item = colecao.buscar(id);
  if (!item) throw new ErroDeValidacao('Este registro não existe mais. Atualize a página.');
  return item;
}

export type DadosDeConta = { id?: string; descricao: string; valor: string; vencimento: string; categoria: string };
export type DadosDeLancamento = { id?: string; tipo: string; descricao: string; valor: string; data: string; categoria: string };
export type DadosDeInvestimento = { id?: string; nome: string; tipo: string; investido: string; atual: string; data: string };

export function criarFinanceiro({ repositorio, hoje, novoId }: Dependencias) {
  const { contas, lancamentos, investimentos } = repositorio;

  return {
    salvarConta(d: DadosDeConta) {
      const atual = d.id ? existente(contas, d.id) : undefined;
      contas.gravar({
        id: atual?.id ?? novoId(),
        descricao: texto(d.descricao, 'descrição'),
        centavos: valor(d.valor),
        vencimento: lerData(d.vencimento),
        categoria: texto(d.categoria, 'categoria'),
        pagaEm: atual?.pagaEm ?? null,
      });
    },
    marcarConta(id: string, paga: boolean) {
      contas.gravar({ ...existente(contas, id), pagaEm: paga ? hoje() : null });
    },
    excluirConta: (id: string) => contas.excluir(id),
    listarContas() {
      const dia = hoje();
      const todas = contas.listar().map((c) => ({ ...c, situacao: situacao(c, dia), venceLogo: venceLogo(c, dia) }));
      const abertas = todas.filter((c) => c.situacao !== 'paga');
      return { abertas, pagas: todas.filter((c) => c.situacao === 'paga').reverse(), totalEmAberto: somar(abertas.map((c) => c.centavos)) };
    },

    salvarLancamento(d: DadosDeLancamento) {
      if (d.tipo !== 'entrada' && d.tipo !== 'saida') throw new ErroDeValidacao('Escolha entrada ou saída.');
      lancamentos.gravar({
        id: d.id ? existente(lancamentos, d.id).id : novoId(),
        tipo: d.tipo,
        descricao: texto(d.descricao, 'descrição'),
        centavos: valor(d.valor),
        data: lerData(d.data),
        categoria: texto(d.categoria, 'categoria'),
      });
    },
    excluirLancamento: (id: string) => lancamentos.excluir(id),
    consultarLancamentos(filtro: Filtro) {
      const itens = lancamentos.listar(filtro);
      return { itens, ...resumir(itens) };
    },
    categorias: () => lancamentos.categorias(),
    sugestoesDeCategoria: () => [...new Set([...CATEGORIAS, ...lancamentos.categorias()])].sort((a, b) => a.localeCompare(b, 'pt-BR')),

    salvarInvestimento(d: DadosDeInvestimento) {
      investimentos.gravar({
        id: d.id ? existente(investimentos, d.id).id : novoId(),
        nome: texto(d.nome, 'nome'),
        tipo: texto(d.tipo, 'tipo'),
        investido: valor(d.investido),
        atual: lerReais(d.atual),
        data: lerData(d.data),
      });
    },
    excluirInvestimento: (id: string) => investimentos.excluir(id),
    consultarInvestimentos() {
      const itens = investimentos.listar();
      return { itens, ...resumirInvestimentos(itens) };
    },
  };
}
