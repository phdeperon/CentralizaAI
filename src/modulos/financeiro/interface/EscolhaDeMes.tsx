'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { nomeDoMes, paraData } from '../../../compartilhado/dominio/datas.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { CalendarioDeMeses } from './Calendario.tsx';

export function EscolhaDeMes({ mes }: { mes: string }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const nome = `${nomeDoMes(`${mes}-01`)} de ${mes.slice(0, 4)}`;
  return (
    <>
      <div className="periodos">
        <button type="button" aria-haspopup="dialog" aria-label={`Escolher o mês. Em exibição: ${nome}`} onClick={() => setAberto(true)}><Icone nome="calendario" />Escolher o mês</button>
      </div>
      {aberto && <CalendarioDeMeses mes={mes} hoje={paraData(new Date())} aplicar={(m) => router.push(`/financeiro/relatorios?mes=${m}`, { scroll: false })} fechar={() => setAberto(false)} />}
    </>
  );
}
