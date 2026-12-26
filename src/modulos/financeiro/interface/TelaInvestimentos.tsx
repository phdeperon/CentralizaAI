import { emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Barra } from '../../../compartilhado/interface/Barra.tsx';
import { Excluir } from '../../../compartilhado/interface/Excluir.tsx';
import { financeiro } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { excluirInvestimento } from './acoes.ts';
import { FormularioInvestimento } from './formularios.tsx';

const comSinal = (v: number) => (v > 0 ? `+ ${emReais(v)}` : v < 0 ? `− ${emReais(-v)}` : emReais(0));

export function TelaInvestimentos() {
  const { itens, investido, atual, diferenca, distribuicao } = financeiro.consultarInvestimentos();
  const tipos = distribuicao.map((d) => d.tipo);
  return (
    <>
      <header className="topo">
        <div><h1>Investimentos</h1><p>Valores informados por você</p></div>
        <FormularioInvestimento tipos={tipos} />
      </header>
      <Abas atual="investimentos" />
      {itens.length === 0 ? (
        <div className="vazio"><h2>Nenhum investimento cadastrado</h2><p>Cadastre o primeiro para ver o total e a distribuição por tipo.</p></div>
      ) : (
        <>
          <dl className="numeros">
            <div className="maior"><dt>Total investido</dt><dd>{emReais(investido)}</dd></div>
            <div><dt>Valor atual</dt><dd>{emReais(atual)}</dd></div>
            <div><dt>Diferença</dt><dd className={diferenca < 0 ? 'negativo' : undefined}>{comSinal(diferenca)}</dd></div>
          </dl>
          <section className="distribuicao"><h2>Distribuição por tipo</h2>
            {distribuicao.map((d) => <Barra key={d.tipo} nome={d.tipo} percentual={d.percentual} valor={`${emReais(d.centavos)}, ${d.percentual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`} />)}
            <p className="nota">Calculada sobre o valor atual.</p>
          </section>
          <table className="tabela">
            <thead><tr><th>Nome</th><th>Tipo</th><th>Data</th><th className="n">Investido</th><th className="n">Atual</th><th className="n">Diferença</th><th><span className="oculto">Ações</span></th></tr></thead>
            <tbody>{itens.map((i) => (
              <tr key={i.id}>
                <th scope="row">{i.nome}</th><td data-r="Tipo">{i.tipo}</td><td data-r="Data">{emBrasileiro(i.data)}</td>
                <td data-r="Investido" className="n">{emReais(i.investido)}</td><td data-r="Atual" className="n">{emReais(i.atual)}</td>
                <td data-r="Diferença" className={`n ${i.atual < i.investido ? 'negativo' : ''}`}>{comSinal(i.atual - i.investido)}</td>
                <td className="botoes"><FormularioInvestimento investimento={i} tipos={tipos} /><Excluir id={i.id} nome={i.nome} acao={excluirInvestimento} /></td>
              </tr>
            ))}</tbody>
          </table>
        </>
      )}
    </>
  );
}
