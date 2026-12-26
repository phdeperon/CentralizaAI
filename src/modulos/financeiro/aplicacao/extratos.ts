import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { avisoDeDuplicado, avisoDeIncompletos, interpretarLeitura } from '../dominio/extrato.ts';
import type { DadosDeLancamento } from './casosDeUso.ts';
import type { Dependencias, LeitorDeExtrato } from './contratos.ts';

export const LIMITE_DO_PDF = 10 * 1024 * 1024;
export type Confirmacao = Omit<DadosDeLancamento, 'id'> & { id: string };

type Partes = Dependencias & { leitor: LeitorDeExtrato; categorias: () => string[]; salvarLancamento: (d: DadosDeLancamento) => void };

export function criarExtratos({ repositorio, leitor, categorias, salvarLancamento, hoje, novoId }: Partes) {
  const { extratos, lancamentos } = repositorio;

  function concluir(id: string) {
    if (!extratos.listar().find((e) => e.id === id)?.propostas.length) extratos.excluir(id);
  }

  return {
    async importar(arquivo: string, pdf: Uint8Array) {
      if (!pdf.length) throw new ErroDeValidacao('Escolha um arquivo PDF.');
      if (pdf.length > LIMITE_DO_PDF) throw new ErroDeValidacao('O PDF passa de 10 MB. Exporte um período menor.');
      if (!new TextDecoder('latin1').decode(pdf.subarray(0, 1024)).includes('%PDF-')) throw new ErroDeValidacao('Este arquivo não é um PDF.');
      const leitura = interpretarLeitura(await leitor.ler(pdf, categorias()));
      if (!leitura.legivel) throw new ErroDeValidacao(`${leitura.motivo} Nenhum lançamento foi criado.`);
      const id = novoId();
      extratos.gravar(
        { id, arquivo: arquivo.slice(0, 120), avisos: leitura.avisos, criadoEm: hoje() },
        leitura.propostas.map((p) => ({ ...p, id: novoId(), extrato: id })),
      );
    },

    pendentes() {
      return extratos.listar().map((e) => {
        const datas = e.propostas.map((p) => p.data).filter(Boolean).sort();
        const existentes = datas.length ? lancamentos.listar({ de: datas[0], ate: datas.at(-1)! }) : [];
        return { ...e, avisos: [...avisoDeIncompletos(e.propostas), ...e.avisos], propostas: e.propostas.map((p) => ({ ...p, duplicado: avisoDeDuplicado(p, existentes, e.propostas) })) };
      });
    },

    confirmar(itens: Confirmacao[]) {
      if (!itens.length) throw new ErroDeValidacao('Nenhum lançamento para confirmar.');
      repositorio.transacao(() => {
        for (const { id, ...dados } of itens) {
          const proposta = extratos.proposta(id);
          if (!proposta) throw new ErroDeValidacao('Um dos lançamentos já foi revisado. Atualize a página.');
          try {
            salvarLancamento(dados);
          } catch (erro) {
            if (erro instanceof ErroDeValidacao) throw new ErroDeValidacao(`${dados.descricao.trim() || 'Lançamento sem descrição'}: ${erro.message}`);
            throw erro;
          }
          extratos.excluirProposta(id);
          concluir(proposta.extrato);
        }
      });
    },

    descartarProposta(id: string) {
      const proposta = extratos.proposta(id);
      if (!proposta) return;
      repositorio.transacao(() => { extratos.excluirProposta(id); concluir(proposta.extrato); });
    },
    descartar: (id: string) => extratos.excluir(id),
  };
}
