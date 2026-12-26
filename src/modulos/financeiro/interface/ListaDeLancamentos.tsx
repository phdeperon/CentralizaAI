'use client';
import { useState } from 'react';
import { emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { Excluir } from '../../../compartilhado/interface/Excluir.tsx';
import { buscarPorDescricao } from '../dominio/busca.ts';
import { ordenarPorValor, proximaOrdem, type OrdemDeValor } from '../dominio/ordem.ts';
import type { Lancamento } from '../dominio/tipos.ts';
import { excluirLancamento } from './acoes.ts';
import { FormularioLancamento } from './formularios.tsx';

const ORDENS = {
  maior: { icone: 'paraBaixo', dica: 'Do maior para o menor', aria: 'descending' },
  menor: { icone: 'paraCima', dica: 'Do menor para o maior', aria: 'ascending' },
  data: { icone: 'ordenar', dica: 'Ordenar por valor', aria: 'none' },
} as const;

/** Lista do período, com ordem por valor e busca que filtra a cada letra, sem recarregar a página. */
export function ListaDeLancamentos({ itens, categorias }: { itens: Lancamento[]; categorias: string[] }) {
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<OrdemDeValor>(null);
  const achados = ordenarPorValor(buscarPorDescricao(itens, busca), ordem);
  const atual = ORDENS[ordem ?? 'data'];
  const buscando = busca.trim() !== '';

  const botaoDeOrdem = (classe: string) => (
    <button type="button" className={`ordem ${classe}`} data-ativa={ordem ? '' : undefined} title={atual.dica} onClick={() => setOrdem(proximaOrdem(ordem))}>
      Valor<span className="oculto">: {atual.dica}</span><Icone nome={atual.icone} />
    </button>
  );

  return (
    <section className="lancamentos" aria-label="Lançamentos do período">
      <div className="busca-lancamentos" role="search">
        <label className="campo">Buscar por descrição
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite parte da descrição" autoComplete="off" maxLength={120} />
        </label>
        <p role="status">{buscando && `${achados.length} de ${itens.length} no período`}</p>
        {achados.length > 1 && botaoDeOrdem('botao secundario')}
      </div>
      {achados.length === 0 ? (
        <div className="vazio"><h2>Nenhuma descrição com “{busca.trim()}”</h2><p>A busca olha só o período e os filtros escolhidos acima.</p>
          <button type="button" className="botao secundario" onClick={() => setBusca('')}>Limpar busca</button></div>
      ) : (
        <table className="tabela" data-parada>
          <thead><tr><th>Descrição</th><th>Data</th><th>Categoria</th><th className="n" aria-sort={atual.aria}>{botaoDeOrdem('')}</th><th><span className="oculto">Ações</span></th></tr></thead>
          <tbody>{achados.map((l) => (
            <tr key={l.id}>
              <th scope="row">{l.descricao}</th>
              <td data-r="Data">{emBrasileiro(l.data)}</td>
              <td data-r="Categoria">{l.categoria}</td>
              <td data-r="Valor" className={`n ${l.tipo}`}><span className="oculto">{l.tipo === 'entrada' ? 'Entrada' : 'Saída'} de </span>{l.tipo === 'entrada' ? '+' : '−'} {emReais(l.centavos)}</td>
              <td className="botoes"><FormularioLancamento lancamento={l} categorias={categorias} /><Excluir id={l.id} nome={l.descricao} acao={excluirLancamento} /></td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}
