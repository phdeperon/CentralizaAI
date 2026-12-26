'use client';
import { useRouter } from 'next/navigation';
import { startTransition, useOptimistic, useState } from 'react';
import { emBrasileiro, limitesDoMes, somarMesesNaData, type Data } from '../../../compartilhado/dominio/datas.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { mesInteiro, type Periodo } from '../dominio/periodo.ts';
import { Calendario, CalendarioDeMeses, type ContaNoDia } from './Calendario.tsx';
import { mesPorExtenso } from './mes.ts';

/** Sem período, a lista mostra todas as contas. */
export function FiltroDeContas({ periodo, hoje, contas }: { periodo?: Periodo; hoje: Data; contas: ContaNoDia[] }) {
  const router = useRouter();
  const [aberto, setAberto] = useState<'mes' | 'periodo' | null>(null);
  const [atual, mostrar] = useOptimistic(periodo);
  const mudar = (novo?: Periodo) => startTransition(() => {
    mostrar(novo);
    router.push(novo ? `/financeiro/contas?${new URLSearchParams(novo)}` : '/financeiro/contas', { scroll: false });
  });

  const atalhos: { nome: string; periodo?: Periodo }[] = [
    { nome: 'Todas' },
    { nome: 'Mês atual', periodo: limitesDoMes(hoje) },
    { nome: 'Próximo mês', periodo: limitesDoMes(somarMesesNaData(`${hoje.slice(0, 7)}-01`, 1)) },
  ];
  const escolhido = atalhos.find((a) => a.periodo?.de === atual?.de && a.periodo?.ate === atual?.ate);
  const mes = !escolhido && atual && mesInteiro(atual) ? mesPorExtenso(atual.de) : undefined;
  const livre = !escolhido && atual && !mes;

  return (
    <div className="periodos" role="group" aria-label="Período">
      {atalhos.map((a) => <button key={a.nome} type="button" aria-pressed={a === escolhido} onClick={() => mudar(a.periodo)}>{a.nome}</button>)}
      <button type="button" aria-pressed={Boolean(mes)} aria-haspopup="dialog" onClick={() => setAberto('mes')}><Icone nome="calendario" />{mes ?? 'Escolher o mês'}</button>
      <button type="button" aria-pressed={Boolean(livre)} aria-haspopup="dialog" onClick={() => setAberto('periodo')}><Icone nome="calendario" />{livre ? `${emBrasileiro(atual.de)} a ${emBrasileiro(atual.ate)}` : 'Filtrar por período'}</button>
      {aberto === 'mes' && <CalendarioDeMeses mes={(atual?.de ?? hoje).slice(0, 7)} hoje={hoje} aplicar={(m) => mudar(limitesDoMes(`${m}-01`))} fechar={() => setAberto(null)} />}
      {aberto === 'periodo' && <Calendario periodo={atual ?? limitesDoMes(hoje)} hoje={hoje} contas={contas} aplicar={mudar} fechar={() => setAberto(null)} />}
    </div>
  );
}
