import { dataValida, emBrasileiro, limitesDoMes, paraData } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { financeiro } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { Filtros } from './Filtros.tsx';
import { FormularioLancamento, FormularioSaldo } from './formularios.tsx';
import { ListaDeLancamentos } from './ListaDeLancamentos.tsx';

export type Parametros = { de?: string; ate?: string; categoria?: string; tipo?: string };

export function TelaLancamentos({ de, ate, categoria, tipo }: Parametros) {
  const hoje = paraData(new Date());
  const mes = limitesDoMes(hoje);
  const filtro = {
    de: de && dataValida(de) ? de : mes.de,
    ate: ate && dataValida(ate) ? ate : mes.ate,
    categoria: categoria || undefined,
    tipo: tipo === 'entrada' || tipo === 'saida' ? tipo : undefined,
  } as const;
  const { itens, entradas, saidas, saldo } = financeiro.consultarLancamentos(filtro);
  const conta = financeiro.saldoDaConta();
  const categorias = financeiro.categorias();
  const contas = financeiro.listarContas().abertas.map((c) => ({ dia: c.vencimento, nome: c.descricao }));

  return (
    <>
      <header className="topo">
        <div><h1>Meu Financeiro</h1><p>{emBrasileiro(filtro.de)} a {emBrasileiro(filtro.ate)}</p></div>
        <FormularioLancamento categorias={categorias} />
      </header>
      <Abas atual="lancamentos" />
      <dl className="numeros">
        <div className="maior">
          <dt>Saldo da conta</dt>
          <dd className={conta && conta.centavos < 0 ? 'negativo' : undefined}>{conta ? emReais(conta.centavos) : 'Não informado'}</dd>
          <dd className="detalhe">
            <span>{conta ? `${emReais(conta.informado.centavos)} informados em ${emBrasileiro(conta.informado.data)}` : 'Diga quanto há no banco para o app acompanhar.'}</span>
            <FormularioSaldo informado={Boolean(conta)} />
          </dd>
        </div>
        <div className="resultado"><dt>Resultado do período</dt><dd className={saldo < 0 ? 'negativo' : undefined}>{emReais(saldo)}</dd></div>
        <div><dt>Entradas</dt><dd>{emReais(entradas)}</dd></div>
        <div><dt>Saídas</dt><dd>{emReais(saidas)}</dd></div>
      </dl>
      <Filtros filtro={filtro} hoje={hoje} categorias={categorias} contas={contas} />
      {itens.length === 0 ? (
        <div className="vazio"><h2>Nenhum lançamento neste período</h2><p>Registre uma entrada ou saída, ou escolha outras datas.</p></div>
      ) : (
        <ListaDeLancamentos itens={itens} categorias={categorias} />
      )}
    </>
  );
}
