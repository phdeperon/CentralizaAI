import { lerData, somarDias } from '../../../compartilhado/dominio/datas.ts';
import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { resumir, resumirInvestimentos, situacao, somar, venceLogo } from '../dominio/calculos.ts';
import { dividirEmParcelas } from '../dominio/parcelas.ts';
import { lerSaldo } from '../dominio/saldo.ts';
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

export type DadosDeConta = { id?: string; descricao: string; valor: string; vencimento: string; categoria: string; parcelas?: string };
export type DadosDeLancamento = { id?: string; tipo: string; descricao: string; valor: string; data: string; categoria: string };
export type DadosDeInvestimento = { id?: string; nome: string; tipo: string; investido: string; atual: string; data: string };

export function criarFinanceiro({ repositorio, hoje, novoId }: Dependencias) {
  const { contas, lancamentos, investimentos } = repositorio;

  return {
    salvarConta(d: DadosDeConta) {
      const comum = { descricao: texto(d.descricao, 'descrição'), categoria: texto(d.categoria, 'categoria') };
      const centavos = valor(d.valor);
      const vencimento = lerData(d.vencimento);
      // Editar muda só a conta escolhida. As outras parcelas da compra continuam como estão.
      if (d.id) return contas.gravar({ ...existente(contas, d.id), ...comum, centavos, vencimento });

      const parcelas = dividirEmParcelas(centavos, Number(d.parcelas || 1), vencimento);
      const compra = parcelas.length > 1 ? novoId() : null;
      repositorio.transacao(() => {
        for (const p of parcelas) contas.gravar({
          ...comum, id: novoId(), centavos: p.centavos, vencimento: p.vencimento, pagaEm: null,
          compra, parcela: compra ? p.numero : null, parcelas: compra ? parcelas.length : null,
        });
      });
    },
    marcarConta(id: string, paga: boolean) {
      contas.gravar({ ...existente(contas, id), pagaEm: paga ? hoje() : null });
    },
    excluirConta(id: string, todasEmAberto = false) {
      const compra = todasEmAberto ? existente(contas, id).compra : null;
      if (!compra) return contas.excluir(id);
      repositorio.transacao(() => {
        for (const c of contas.listar()) if (c.compra === compra && !c.pagaEm) contas.excluir(c.id);
      });
    },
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
    informarSaldo(d: { valor: string; data: string }) {
      const data = lerData(d.data);
      if (data > hoje()) throw new ErroDeValidacao('Use a data de hoje ou uma anterior.');
      repositorio.saldo.gravar({ centavos: lerSaldo(d.valor), data });
    },
    /** O saldo informado mais o que entrou e saiu nos dias seguintes, até hoje. */
    saldoDaConta() {
      const informado = repositorio.saldo.ler();
      if (!informado) return undefined;
      const depois = lancamentos.listar({ de: somarDias(informado.data, 1), ate: hoje() });
      return { centavos: informado.centavos + resumir(depois).saldo, informado };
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
