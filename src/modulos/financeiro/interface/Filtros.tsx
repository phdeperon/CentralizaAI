'use client';
import { useRouter } from 'next/navigation';
import { startTransition, useOptimistic, useState } from 'react';
import { emBrasileiro, limitesDoMes, type Data } from '../../../compartilhado/dominio/datas.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { ultimosDias } from '../dominio/periodo.ts';
import type { Filtro } from '../dominio/tipos.ts';
import { Calendario, type ContaNoDia } from './Calendario.tsx';

type Props = { filtro: Filtro; hoje: Data; categorias: string[]; contas: ContaNoDia[] };

/** Cada escolha já atualiza a lista, sem botão de confirmar. */
export function Filtros({ filtro, hoje, categorias, contas }: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [atual, mostrar] = useOptimistic(filtro);
  const mudar = (parte: Partial<Filtro>) => startTransition(() => {
    const novo = { ...atual, ...parte };
    mostrar(novo);
    const busca = new URLSearchParams(Object.entries(novo).filter((e): e is [string, string] => Boolean(e[1])));
    router.push(`/financeiro?${busca}`, { scroll: false });
  });

  const atalhos = [
    { nome: 'Mês atual', periodo: limitesDoMes(hoje) },
    ...[7, 15, 30].map((n) => ({ nome: `${n} dias`, periodo: ultimosDias(hoje, n) })),
  ];
  const escolhido = atalhos.find(({ periodo }) => periodo.de === atual.de && periodo.ate === atual.ate);

  return (
    <div className="filtros">
      <div className="periodos" role="group" aria-label="Período">
        {atalhos.map((a) => (
          <button key={a.nome} type="button" aria-pressed={a === escolhido} onClick={() => mudar(a.periodo)}>{a.nome}</button>
        ))}
        <button type="button" aria-pressed={!escolhido} aria-haspopup="dialog" onClick={() => setAberto(true)}>
          <Icone nome="calendario" />{escolhido ? 'Filtrar por período' : `${emBrasileiro(atual.de)} a ${emBrasileiro(atual.ate)}`}
        </button>
      </div>
      <label className="campo">Categoria
        <select value={atual.categoria ?? ''} onChange={(e) => mudar({ categoria: e.target.value || undefined })}>
          <option value="">Todas</option>{categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="campo">Tipo
        <select value={atual.tipo ?? ''} onChange={(e) => mudar({ tipo: (e.target.value || undefined) as Filtro['tipo'] })}>
          <option value="">Todos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option>
        </select>
      </label>
      {aberto && <Calendario periodo={atual} hoje={hoje} contas={contas} aplicar={mudar} fechar={() => setAberto(false)} />}
    </div>
  );
}
