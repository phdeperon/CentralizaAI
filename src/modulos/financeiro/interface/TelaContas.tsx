import { emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { financeiro } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { excluirConta, marcarConta } from './acoes.ts';
import { Excluir, FormularioConta } from './formularios.tsx';

type Item = ReturnType<typeof financeiro.listarContas>['abertas'][number];

function Lista({ contas, categorias }: { contas: Item[]; categorias: string[] }) {
  return (
    <ul className="contas">{contas.map((c) => (
      <li key={c.id} className={c.situacao === 'atrasada' ? 'atrasada' : c.venceLogo ? 'logo' : undefined}>
        <div>
          <strong>{c.descricao}</strong>
          <span className="situacao">
            {c.situacao === 'paga' ? `Paga em ${emBrasileiro(c.pagaEm!)}` : c.situacao === 'atrasada' ? `Atrasada, venceu em ${emBrasileiro(c.vencimento)}`
              : `${c.venceLogo ? 'Vence logo' : 'Pendente'}, ${emBrasileiro(c.vencimento)}`}
          </span>
          <span>{c.categoria}</span>
        </div>
        <strong className="valor">{emReais(c.centavos)}</strong>
        <div className="botoes">
          <form action={marcarConta}>
            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="paga" value={c.pagaEm ? 'nao' : 'sim'} />
            <button className="botao texto" aria-label={`${c.pagaEm ? 'Reabrir' : 'Marcar como paga'}: ${c.descricao}`}>{c.pagaEm ? 'Reabrir' : 'Marcar como paga'}</button>
          </form>
          <FormularioConta conta={c} categorias={categorias} />
          <Excluir id={c.id} nome={c.descricao} acao={excluirConta} />
        </div>
      </li>
    ))}</ul>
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
