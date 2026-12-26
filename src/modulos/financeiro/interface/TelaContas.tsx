import { emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { financeiro } from '../composicao.ts';
import { agruparPorCompra } from '../dominio/agrupar.ts';
import { Abas } from './Abas.tsx';
import { excluirConta, marcarConta } from './acoes.ts';
import { Excluir, FormularioConta } from './formularios.tsx';

type Item = ReturnType<typeof financeiro.listarContas>['abertas'][number];

const cor = (c: Item) => (c.situacao === 'atrasada' ? 'atrasada' : c.venceLogo ? 'logo' : undefined);

/** `daCompra` é o total de parcelas em aberto da mesma compra, contando esta. */
function Linha({ c, categorias, daCompra }: { c: Item; categorias: string[]; daCompra: number }) {
  const nome = c.parcela ? `${c.descricao}, parcela ${c.parcela} de ${c.parcelas}` : c.descricao;
  return (
    <div className="linha">
      <div>
        <strong>{c.descricao}</strong>
        <span className="situacao">
          {c.situacao === 'paga' ? `Paga em ${emBrasileiro(c.pagaEm!)}` : c.situacao === 'atrasada' ? `Atrasada, venceu em ${emBrasileiro(c.vencimento)}`
            : `${c.venceLogo ? 'Vence logo' : 'Pendente'}, ${emBrasileiro(c.vencimento)}`}
        </span>
        <span>{c.categoria}{c.parcela && `, parcela ${c.parcela} de ${c.parcelas}`}</span>
      </div>
      <strong className="valor">{emReais(c.centavos)}</strong>
      <div className="botoes">
        <form action={marcarConta}>
          <input type="hidden" name="id" value={c.id} /><input type="hidden" name="paga" value={c.pagaEm ? 'nao' : 'sim'} />
          <button className="botao texto" aria-label={`${c.pagaEm ? 'Reabrir' : 'Marcar como paga'}: ${nome}`}>{c.pagaEm ? 'Reabrir' : 'Marcar como paga'}</button>
        </form>
        <FormularioConta conta={c} categorias={categorias} />
        <Excluir id={c.id} nome={nome} acao={excluirConta}>
          {!c.pagaEm && daCompra > 1 && <fieldset className="opcoes em-coluna"><legend>O que excluir</legend>
            <label><input type="radio" name="quais" value="esta" defaultChecked /> Só esta parcela</label>
            <label><input type="radio" name="quais" value="abertas" /> As {daCompra} parcelas em aberto desta compra</label>
          </fieldset>}
        </Excluir>
      </div>
    </div>
  );
}

/** Um card por compra. As demais parcelas ficam recolhidas e abrem pela seta. */
function Lista({ contas, categorias }: { contas: Item[]; categorias: string[] }) {
  return (
    <ul className="contas">{agruparPorCompra(contas).map(({ chave, principal, outras }) => {
      const daCompra = outras.length + 1;
      const atrasadas = outras.filter((c) => c.situacao === 'atrasada').length;
      return (
        <li key={chave} className={cor(principal)}>
          <Linha key={principal.id} c={principal} categorias={categorias} daCompra={daCompra} />
          {outras.length > 0 && <details className="outras">
            <summary><Icone nome="seta" />
              {outras.length === 1 ? 'Mais 1 parcela' : `Mais ${outras.length} parcelas`}, {emReais(outras.reduce((t, c) => t + c.centavos, 0))}
              {atrasadas > 0 && <strong>{atrasadas === 1 ? '1 atrasada' : `${atrasadas} atrasadas`}</strong>}
            </summary>
            <ul>{outras.map((c) => <li key={c.id} className={cor(c)}><Linha c={c} categorias={categorias} daCompra={daCompra} /></li>)}</ul>
          </details>}
        </li>
      );
    })}</ul>
  );
}

export function TelaContas() {
  const { abertas, pagas, totalEmAberto } = financeiro.listarContas();
  const categorias = financeiro.categorias();
  return (
    <>
      <header className="topo">
        <div><h1>Contas a pagar</h1><p>{emReais(totalEmAberto)} em aberto</p></div>
        <FormularioConta categorias={categorias} />
      </header>
      <Abas atual="contas" />
      {abertas.length === 0
        ? <div className="vazio"><h2>Nenhuma conta em aberto</h2><p>As contas cadastradas aparecem aqui em ordem de vencimento.</p></div>
        : <Lista contas={abertas} categorias={categorias} />}
      <p className="nota">Marcar uma conta como paga não cria uma saída. Registre o pagamento em Lançamentos para ele entrar no saldo.</p>
      {pagas.length > 0 && <details><summary>Contas pagas ({pagas.length})</summary><Lista contas={pagas} categorias={categorias} /></details>}
    </>
  );
}
