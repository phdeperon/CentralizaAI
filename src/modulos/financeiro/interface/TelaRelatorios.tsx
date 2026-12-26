import { nomeDoMes } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Barra } from '../../../compartilhado/interface/Barra.tsx';
import { ia, relatorios } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { Explicacao } from './Explicacao.tsx';
import { SemChave } from './SemChave.tsx';

const titulo = (mes: string) => `${nomeDoMes(`${mes}-01`)} de ${mes.slice(0, 4)}`;

export function TelaRelatorios({ mes }: { mes?: string }) {
  const r = relatorios.montar(mes);
  const maiorCategoria = Math.max(...r.categorias.map((c) => c.centavos), 1);
  const maiorMes = Math.max(...r.meses.flatMap((m) => [m.entradas, m.saidas]), 1);
  return (
    <>
      <header className="topo">
        <div><h1>Relatório de {titulo(r.mes)}</h1><p>{r.emAndamento ? 'Mês em andamento: os valores ainda podem mudar.' : 'Valores calculados pelo sistema.'}</p></div>
        <form className="botoes" key={r.mes}><label className="campo">Mês<input type="month" name="mes" defaultValue={r.mes} required /></label><button className="botao secundario ver">Ver mês</button></form>
      </header>
      <Abas atual="relatorios" />
      {r.quantidade === 0 ? (
        <div className="vazio"><h2>Nenhum lançamento em {titulo(r.mes)}</h2><p>Escolha outro mês, registre um lançamento ou importe um extrato.</p></div>
      ) : (
        <>
          <dl className="numeros">
            <div className="maior"><dt>Saldo do mês</dt><dd className={r.saldo < 0 ? 'negativo' : undefined}>{emReais(r.saldo)}</dd></div>
            <div><dt>Entradas</dt><dd>{emReais(r.entradas)}</dd></div>
            <div><dt>Saídas</dt><dd>{emReais(r.saidas)}</dd></div>
          </dl>
          <div className="relatorio">
            <section className="distribuicao"><h2>Gastos por categoria</h2>
              {r.categorias.length ? r.categorias.map((c) => <Barra key={c.categoria} nome={c.categoria} valor={`${emReais(c.centavos)}, ${c.percentual}%`} percentual={(c.centavos / maiorCategoria) * 100} />) : <p>Nenhuma saída neste mês.</p>}
            </section>
            <section className="leitura-ia"><h2>Leitura da IA</h2>{ia.configurada() ? <Explicacao key={r.mes} mes={r.mes} /> : <SemChave />}</section>
          </div>
        </>
      )}
      {r.quantidade > 0 && (
        <section className="distribuicao"><h2>Comparação entre meses</h2>
          {r.diferencaDeSaidas === null ? <p>Não há lançamentos no mês anterior para comparar.</p> : (
            <p>{r.diferencaDeSaidas === 0 ? 'As saídas foram iguais às do mês anterior.' : `As saídas ${r.diferencaDeSaidas > 0 ? 'subiram' : 'caíram'} ${emReais(Math.abs(r.diferencaDeSaidas))} em relação ao mês anterior.`}
              {r.aumentos.length > 0 && ` Maiores aumentos: ${r.aumentos.map((a) => `${a.categoria} (+ ${emReais(a.diferenca)})`).join(', ')}.`}</p>
          )}
          {r.meses.length > 1 && <div className="meses">{r.meses.map((m) => (
            <div key={m.mes}><h3>{titulo(m.mes)}</h3>
              <Barra nome="Entradas" valor={emReais(m.entradas)} percentual={(m.entradas / maiorMes) * 100} />
              <Barra nome="Saídas" valor={emReais(m.saidas)} percentual={(m.saidas / maiorMes) * 100} tinta />
            </div>
          ))}</div>}
        </section>
      )}
    </>
  );
}
