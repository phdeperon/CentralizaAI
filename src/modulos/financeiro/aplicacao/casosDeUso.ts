import { lerData, somarDias } from '../../../compartilhado/dominio/datas.ts';
import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { trocarImagem } from '../../../compartilhado/dominio/imagem.ts';
import { lerTexto } from '../../../compartilhado/dominio/texto.ts';
import { custoDasAssinaturas, proximaRenovacao } from '../dominio/assinatura.ts';
import { resumir, resumirInvestimentos, situacao, somar, venceLogo } from '../dominio/calculos.ts';
import { dividirEmParcelas } from '../dominio/parcelas.ts';
import type { Periodo } from '../dominio/periodo.ts';
import { lerSaldo } from '../dominio/saldo.ts';
import type { Filtro } from '../dominio/tipos.ts';
import type { Colecao, Dependencias } from './contratos.ts';

const CATEGORIAS = ['Alimentação', 'Casa', 'Educação', 'Lazer', 'Mercado', 'Outros', 'Saúde', 'Trabalho', 'Transporte'];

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
export type DadosDeAssinatura = { id?: string; nome: string; preco: string; renovacao: string; ciclo: string; imagem: string };

export function criarFinanceiro({ repositorio, album, hoje, novoId }: Dependencias) {
  const { contas, lancamentos, investimentos, assinaturas } = repositorio;

  return {
    salvarConta(d: DadosDeConta) {
      const comum = { descricao: lerTexto(d.descricao, 'descrição'), categoria: lerTexto(d.categoria, 'categoria') };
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
    /** As contas que vencem no período, pagas ou não. */
    contasDoPeriodo({ de, ate }: Periodo) {
      const { abertas, pagas } = this.listarContas();
      const dentro = <T extends { vencimento: string }>(lista: T[]) => lista.filter((c) => c.vencimento >= de && c.vencimento <= ate);
      const [aPagar, jaPagas] = [dentro(abertas), dentro(pagas)];
      const [totalAPagar, totalPago] = [aPagar, jaPagas].map((lista) => somar(lista.map((c) => c.centavos)));
      return { abertas: aPagar, pagas: jaPagas, totalAPagar, totalPago, total: totalAPagar + totalPago, atrasadasAntes: abertas.filter((c) => c.situacao === 'atrasada' && c.vencimento < de) };
    },

    salvarLancamento(d: DadosDeLancamento) {
      if (d.tipo !== 'entrada' && d.tipo !== 'saida') throw new ErroDeValidacao('Escolha entrada ou saída.');
      lancamentos.gravar({
        id: d.id ? existente(lancamentos, d.id).id : novoId(),
        tipo: d.tipo,
        descricao: lerTexto(d.descricao, 'descrição'),
        centavos: valor(d.valor),
        data: lerData(d.data),
        categoria: lerTexto(d.categoria, 'categoria'),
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
        nome: lerTexto(d.nome, 'nome'),
        tipo: lerTexto(d.tipo, 'tipo'),
        investido: valor(d.investido),
        atual: lerReais(d.atual),
        data: lerData(d.data),
      });
    },
    salvarAssinatura(d: DadosDeAssinatura) {
      if (d.ciclo !== 'mensal' && d.ciclo !== 'anual') throw new ErroDeValidacao('Escolha se a cobrança é mensal ou anual.');
      const atual = d.id ? existente(assinaturas, d.id) : undefined;
      const informada = lerData(d.renovacao);
      // O formulário mostra a próxima renovação. Se ela não foi mexida, a data original continua valendo.
      const renovacao = atual && atual.ciclo === d.ciclo && informada === proximaRenovacao(atual, hoje()) ? atual.renovacao : informada;
      const dados = { id: atual?.id ?? novoId(), nome: lerTexto(d.nome, 'nome'), centavos: valor(d.preco), renovacao, ciclo: d.ciclo } as const;
      repositorio.transacao(() => assinaturas.gravar({ ...dados, imagem: trocarImagem(album, atual?.imagem ?? null, d.imagem) }));
    },
    excluirAssinatura(id: string) {
      const imagem = assinaturas.buscar(id)?.imagem;
      repositorio.transacao(() => { assinaturas.excluir(id); if (imagem) album.excluir(imagem); });
    },
    consultarAssinaturas() {
      const dia = hoje();
      const itens = assinaturas.listar().map((a) => ({ ...a, proxima: proximaRenovacao(a, dia) })).sort((a, b) => a.proxima.localeCompare(b.proxima));
      return { itens, ...custoDasAssinaturas(itens) };
    },

    excluirInvestimento: (id: string) => investimentos.excluir(id),
    consultarInvestimentos() {
      const itens = investimentos.listar();
      return { itens, ...resumirInvestimentos(itens) };
    },
  };
}
