import Link from 'next/link';
import { dataValida, emBrasileiro, limitesDoMes, paraData } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { financeiro } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { FormularioLancamento } from './formularios.tsx';
import { ListaDeLancamentos } from './ListaDeLancamentos.tsx';

export type Parametros = { de?: string; ate?: string; categoria?: string; tipo?: string };

export function TelaLancamentos({ de, ate, categoria, tipo }: Parametros) {
  const mes = limitesDoMes(paraData(new Date()));
  const filtro = {
    de: de && dataValida(de) ? de : mes.de,
    ate: ate && dataValida(ate) ? ate : mes.ate,
    categoria: categoria || undefined,
    tipo: tipo === 'entrada' || tipo === 'saida' ? tipo : undefined,
  } as const;
  const { itens, entradas, saidas, saldo } = financeiro.consultarLancamentos(filtro);
  const categorias = financeiro.categorias();

  return (
    <>
      <header className="topo">
        <div><h1>Meu Financeiro</h1><p>{emBrasileiro(filtro.de)} a {emBrasileiro(filtro.ate)}</p></div>
        <FormularioLancamento categorias={categorias} />
      </header>
      <Abas atual="lancamentos" />
      <dl className="numeros">
        <div className="maior"><dt>Saldo do período</dt><dd className={saldo < 0 ? 'negativo' : undefined}>{emReais(saldo)}</dd></div>
        <div><dt>Entradas</dt><dd>{emReais(entradas)}</dd></div>
        <div><dt>Saídas</dt><dd>{emReais(saidas)}</dd></div>
      </dl>
      <form className="filtros" key={JSON.stringify(filtro)}>
        <label className="campo">De<input type="date" name="de" defaultValue={filtro.de} /></label>
        <label className="campo">Até<input type="date" name="ate" defaultValue={filtro.ate} /></label>
        <label className="campo">Categoria
          <select name="categoria" defaultValue={filtro.categoria ?? ''}><option value="">Todas</option>{categorias.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="campo">Tipo
          <select name="tipo" defaultValue={filtro.tipo ?? ''}><option value="">Todos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option></select>
        </label>
        <button className="botao secundario">Filtrar</button>
        <Link className="botao texto" href="/financeiro">Mês atual</Link>
      </form>
      {itens.length === 0 ? (
        <div className="vazio"><h2>Nenhum lançamento neste período</h2><p>Registre uma entrada ou saída, ou escolha outras datas.</p></div>
      ) : (
        <ListaDeLancamentos itens={itens} categorias={categorias} />
      )}
    </>
  );
}
