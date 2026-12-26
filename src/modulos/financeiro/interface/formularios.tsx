import { paraCampo } from '../../../compartilhado/dominio/dinheiro.ts';
import { paraData } from '../../../compartilhado/dominio/datas.ts';
import { Campo } from '../../../compartilhado/interface/Campo.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import type { ReactNode } from 'react';
import type { Resposta } from '../../../compartilhado/interface/acao.ts';
import type { Conta, Investimento, Lancamento } from '../dominio/tipos.ts';
import { CampoData } from './CampoData.tsx';
import { Parcelamento } from './Parcelamento.tsx';
import { informarSaldo, salvarConta, salvarInvestimento, salvarLancamento } from './acoes.ts';

const TIPOS = ['Ações', 'Criptomoedas', 'Fundos', 'Poupança', 'Previdência', 'Renda fixa'];
const juntar = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort((x, y) => x.localeCompare(y, 'pt-BR'));

const CampoValor = ({ rotulo = 'Valor (R$)', name = 'valor', centavos }: { rotulo?: string; name?: string; centavos?: number }) => (
  <Campo rotulo={rotulo} name={name} inputMode="decimal" placeholder="0,00" defaultValue={centavos === undefined ? '' : paraCampo(centavos)} />
);
const modo = (nome?: string) => nome
  ? { rotulo: 'Editar', nome: `Editar ${nome}`, estilo: 'texto' as const }
  : { estilo: 'principal' as const };

export function FormularioConta({ conta, categorias }: { conta?: Conta; categorias: string[] }) {
  return (
    <Dialogo rotulo="Nova conta" {...modo(conta && (conta.parcela ? `${conta.descricao}, parcela ${conta.parcela} de ${conta.parcelas}` : conta.descricao))} titulo={conta ? 'Editar conta' : 'Nova conta'} acao={salvarConta}>
      <input type="hidden" name="id" defaultValue={conta?.id} />
      <Campo rotulo="Descrição" name="descricao" defaultValue={conta?.descricao} />
      {conta ? <>
        <CampoValor centavos={conta.centavos} />
        <CampoData rotulo="Vencimento" name="vencimento" defaultValue={conta.vencimento} />
        {conta.parcela && <p className="nota">Parcela {conta.parcela} de {conta.parcelas}. A mudança vale só para ela.</p>}
      </> : <Parcelamento />}
      <Campo rotulo="Categoria" name="categoria" sugestoes={categorias} defaultValue={conta?.categoria} />
    </Dialogo>
  );
}

export function FormularioLancamento({ lancamento, categorias }: { lancamento?: Lancamento; categorias: string[] }) {
  return (
    <Dialogo rotulo="Novo lançamento" {...modo(lancamento?.descricao)} titulo={lancamento ? 'Editar lançamento' : 'Novo lançamento'} acao={salvarLancamento}>
      <input type="hidden" name="id" defaultValue={lancamento?.id} />
      <fieldset className="opcoes"><legend>Tipo</legend>
        <label><input type="radio" name="tipo" value="saida" defaultChecked={lancamento?.tipo !== 'entrada'} /> Saída</label>
        <label><input type="radio" name="tipo" value="entrada" defaultChecked={lancamento?.tipo === 'entrada'} /> Entrada</label>
      </fieldset>
      <Campo rotulo="Descrição" name="descricao" defaultValue={lancamento?.descricao} />
      <CampoValor centavos={lancamento?.centavos} />
      <CampoData rotulo="Data" name="data" defaultValue={lancamento?.data ?? paraData(new Date())} />
      <Campo rotulo="Categoria" name="categoria" sugestoes={categorias} defaultValue={lancamento?.categoria} />
    </Dialogo>
  );
}

export function FormularioInvestimento({ investimento, tipos }: { investimento?: Investimento; tipos: string[] }) {
  return (
    <Dialogo rotulo="Novo investimento" {...modo(investimento?.nome)} titulo={investimento ? 'Editar investimento' : 'Novo investimento'} acao={salvarInvestimento}>
      <input type="hidden" name="id" defaultValue={investimento?.id} />
      <Campo rotulo="Nome" name="nome" defaultValue={investimento?.nome} />
      <Campo rotulo="Tipo" name="tipo" sugestoes={juntar(TIPOS, tipos)} defaultValue={investimento?.tipo} />
      <CampoValor rotulo="Quantia investida (R$)" name="investido" centavos={investimento?.investido} />
      <CampoValor rotulo="Valor atual (R$)" name="atual" centavos={investimento?.atual} />
      <CampoData rotulo="Data" name="data" defaultValue={investimento?.data ?? paraData(new Date())} />
    </Dialogo>
  );
}

export function FormularioSaldo({ informado }: { informado: boolean }) {
  return (
    <Dialogo rotulo={informado ? 'Atualizar' : 'Informar saldo'} nome={informado ? 'Atualizar saldo da conta' : undefined} estilo={informado ? 'texto' : 'principal'} titulo="Saldo da conta" acao={informarSaldo}>
      <p>Copie o saldo que aparece no app do seu banco. A partir do dia seguinte, os lançamentos somam e descontam dele.</p>
      <Campo rotulo="Saldo no banco (R$)" name="valor" placeholder="0,00" />
      <CampoData rotulo="Saldo no fim do dia" name="data" max={paraData(new Date())} defaultValue={paraData(new Date())} />
      <p className="nota">Se a conta estiver no negativo, comece com o sinal de menos. Os lançamentos do próprio dia já devem estar nesse saldo.</p>
    </Dialogo>
  );
}

type PropsExcluir = { id: string; nome: string; acao: (d: FormData) => Promise<Resposta>; children?: ReactNode };
export function Excluir({ id, nome, acao, children }: PropsExcluir) {
  return (
    <Dialogo rotulo="Excluir" nome={`Excluir ${nome}`} titulo={`Excluir “${nome}”?`} acao={acao} confirmar="Excluir" estilo="perigo">
      <input type="hidden" name="id" defaultValue={id} />
      {children}
      <p>Esta exclusão não pode ser desfeita.</p>
    </Dialogo>
  );
}
