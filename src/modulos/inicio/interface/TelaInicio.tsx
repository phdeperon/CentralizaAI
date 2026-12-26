import Link from 'next/link';
import { emBrasileiro, limitesDoMes, nomeDoMes, paraData, porExtenso } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Barra } from '../../../compartilhado/interface/Barra.tsx';
import { cerebro } from '../../cerebro/index.ts';
import { financeiro } from '../../financeiro/index.ts';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function TelaInicio() {
  const hoje = paraData(new Date());
  const mes = financeiro.consultarLancamentos(limitesDoMes(hoje));
  const conta = financeiro.saldoDaConta();
  const destaque = conta?.centavos ?? mes.saldo;
  const { abertas, totalEmAberto } = financeiro.listarContas();
  const investimentos = financeiro.consultarInvestimentos();
  const anotacoes = cerebro.listar().slice(0, 4);
  const atrasadas = abertas.filter((c) => c.situacao === 'atrasada').length;
  const logo = abertas.filter((c) => c.venceLogo).length;
  const maior = Math.max(mes.entradas, mes.saidas, 1);

  return (
    <>
      <header className="abertura">
        {atrasadas > 0 && <Link href="/financeiro/contas" className="etiqueta urgente">{plural(atrasadas, 'conta atrasada', 'contas atrasadas')}</Link>}
        <h1>{porExtenso(hoje)}</h1>
        {logo > 0 && <Link href="/financeiro/contas" className="etiqueta">{plural(logo, 'conta vence', 'contas vencem')} em até 7 dias</Link>}
        {!atrasadas && !logo && <span className="etiqueta">Nenhuma conta perto de vencer</span>}
      </header>
      <div className="inicio">
        <Link href="/financeiro" className="quadro saldo">
          <h2>{conta ? 'Saldo da conta' : `Resultado de ${nomeDoMes(hoje)}`}</h2>
          <strong className={`grande ${destaque < 0 ? 'negativo' : ''}`}>{emReais(destaque)}</strong>
          {conta && <p>Resultado de {nomeDoMes(hoje)}: {emReais(mes.saldo)}</p>}
          {mes.itens.length ? <>
            <Barra nome="Entradas" valor={emReais(mes.entradas)} percentual={(mes.entradas / maior) * 100} />
            <Barra nome="Saídas" valor={emReais(mes.saidas)} percentual={(mes.saidas / maior) * 100} tinta />
          </> : <p>Nenhum lançamento neste mês.</p>}
        </Link>
        <Link href="/financeiro/contas" className="quadro proximas">
          <h2>Próximas contas</h2>
          {abertas.length ? <>
            <ul>{abertas.slice(0, 4).map((c) => <li key={c.id}><span>{c.descricao}{c.parcela && ` (${c.parcela}/${c.parcelas})`}</span><strong className={c.situacao === 'atrasada' ? 'negativo' : undefined}>{c.situacao === 'atrasada' ? 'Atrasada, ' : ''}{emBrasileiro(c.vencimento)}</strong></li>)}</ul>
            <p>Em aberto: {emReais(totalEmAberto)}</p>
          </> : <p>Nenhuma conta em aberto.</p>}
        </Link>
        <Link href="/cerebro" className="quadro anotacoes">
          <h2>Últimas anotações</h2>
          {anotacoes.length ? <ul>{anotacoes.map((a) => <li key={a.caminho}>{a.titulo}</li>)}</ul> : <p>Nenhuma anotação ainda.</p>}
        </Link>
        <Link href="/financeiro/investimentos" className="quadro investimentos">
          <h2>Total investido</h2>
          <strong className="medio">{emReais(investimentos.investido)}</strong>
          <p>{investimentos.itens.length ? `Valor atual: ${emReais(investimentos.atual)}` : 'Nenhum investimento cadastrado.'}</p>
        </Link>
      </div>
    </>
  );
}
