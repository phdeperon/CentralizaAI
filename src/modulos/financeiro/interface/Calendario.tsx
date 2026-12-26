'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { emBrasileiro, nomeDoMes, porExtenso, somarDias, somarMesesNaData, type Data } from '../../../compartilhado/dominio/datas.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { contarDias, diasDaFolha, escolherDia, type Periodo, type Selecao } from '../dominio/periodo.ts';
import './calendario.css';

export type ContaNoDia = { dia: Data; nome: string };
type Props = {
  /** Vazio quando ainda não há data. */
  periodo: Periodo; hoje: Data; aplicar: (p: Periodo) => void; fechar: () => void;
  /** Escolhe uma data só, com um clique. */
  unico?: boolean; rotulo?: string; max?: Data; contas?: ContaNoDia[];
};

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const PASSOS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

type PropsMoldura = { rotulo: string; focar: string; fechar: () => void; cartao: ReactNode; virar: (passo: number) => void; unidade: 'mês' | 'ano'; children: (sair: () => void) => ReactNode };

/** O cartão laranja e a folha presa por argolas. É montada já aberta. */
function Moldura({ rotulo, focar, fechar, cartao, virar, unidade, children }: PropsMoldura) {
  const janela = useRef<HTMLDialogElement>(null);
  const primeiro = useRef(focar);
  useEffect(() => {
    janela.current!.showModal();
    janela.current!.querySelector<HTMLElement>(primeiro.current)?.focus();
  }, []);
  return (
    <dialog ref={janela} className="calendario" aria-label={rotulo} onClose={fechar}>
      <div className="cartao">{cartao}</div>
      <div className="folha">
        <div className="topo-da-folha">
          <button type="button" aria-label={unidade === 'mês' ? 'Mês anterior' : 'Ano anterior'} onClick={() => virar(-1)}><Icone nome="seta" /></button>
          <i /><i />
          <button type="button" aria-label={unidade === 'mês' ? 'Próximo mês' : 'Próximo ano'} onClick={() => virar(1)}><Icone nome="seta" /></button>
        </div>
        <div className="miolo">{children(() => janela.current?.close())}</div>
      </div>
    </dialog>
  );
}

/** Calendário de parede: o cartão mostra o dia em foco e a folha escolhe o período ou a data. */
export function Calendario({ periodo, hoje, aplicar, fechar, unico = false, rotulo = 'Filtrar por período', max, contas = [] }: Props) {
  const inicial = (hoje >= periodo.de && hoje <= periodo.ate ? hoje : periodo.ate) || hoje;
  const [selecao, setSelecao] = useState<Selecao>(periodo);
  const [dia, setDia] = useState(inicial);
  const [folha, setFolha] = useState(inicial.slice(0, 7));
  const grade = useRef<HTMLDivElement>(null);
  const focar = useRef(false);

  useEffect(() => {
    if (!focar.current) return;
    focar.current = false;
    grade.current?.querySelector<HTMLElement>(`[data-dia="${dia}"]`)?.focus();
  }, [dia]);

  const [ano, mes] = folha.split('-').map(Number);
  const virar = (meses: number) => setFolha(somarMesesNaData(`${folha}-01`, meses).slice(0, 7));
  const teclar = (e: KeyboardEvent) => {
    const alvo = PASSOS[e.key] ? somarDias(dia, PASSOS[e.key]) : e.key === 'PageUp' ? somarMesesNaData(dia, -1) : e.key === 'PageDown' ? somarMesesNaData(dia, 1) : null;
    if (!alvo) return;
    const novo = max && alvo > max ? max : alvo;
    e.preventDefault();
    focar.current = true;
    setDia(novo);
    setFolha(novo.slice(0, 7));
  };

  const dias = diasDaFolha(`${folha}-01`);
  // O Tab entra na folha pelo dia em foco ou, se ele não está nela, pelo primeiro do mês.
  const entrada = dias.includes(dia) && !(max && dia > max) ? dia : `${folha}-01`;
  const doMes = contas.filter((c) => c.dia.startsWith(folha));
  const fim = selecao.ate ?? selecao.de;
  const total = selecao.de ? contarDias({ de: selecao.de, ate: fim }) : 0;
  const [semana] = porExtenso(dia).split(',');

  return (
    <Moldura rotulo={rotulo} focar={`[data-dia="${inicial}"]`} fechar={fechar} virar={virar} unidade="mês" cartao={<>
        <span className="mes-do-dia">{MESES[Number(dia.slice(5, 7)) - 1]} {dia.slice(0, 4)}</span>
        <p className="dia"><strong>{dia.slice(8)}</strong>{semana}</p>
        {!unico && <div className="contas-do-mes">
          <h3>Contas em aberto</h3>
          {doMes.length === 0 ? <p>Nenhuma neste mês</p> : <ul>{doMes.slice(0, 3).map((c, i) => (
            <li key={i}><i data-cor={i % 3} /><strong>{c.dia.slice(8)}</strong><span>{c.nome}</span></li>
          ))}</ul>}
          {doMes.length > 3 && <p>e mais {doMes.length - 3}</p>}
        </div>}
        <p className="escolha" role="status">
          {unico ? <>{periodo.de ? emBrasileiro(periodo.de) : 'Sem data'}<span>{periodo.de ? 'Data atual do campo' : 'Escolha um dia'}</span></> : selecao.ate ? <>{emBrasileiro(selecao.de)} a {emBrasileiro(fim)}<span>{total === 1 ? '1 dia' : `${total} dias`}</span></> : <>A partir de {emBrasileiro(selecao.de)}<span>Escolha o último dia</span></>}
        </p>
      </>}>
      {(sair) => <>
        <header><h2 aria-live="polite">{nomeDoMes(`${folha}-01`)} <span>{ano}</span></h2><span>Folha {mes}/12</span></header>
        <div className="meses-do-ano" role="group" aria-label={`Meses de ${ano}`}>{MESES.map((m, i) => (
          <button key={m} type="button" aria-label={nomeDoMes(`${ano}-${String(i + 1).padStart(2, '0')}-01`)} aria-pressed={i + 1 === mes} onClick={() => virar(i + 1 - mes)}>{m}</button>
        ))}</div>
        <div className="semana" aria-hidden="true">{SEMANA.map((s) => <span key={s}>{s}</span>)}</div>
        <div className="dias" ref={grade} role="group" aria-label="Dias" onKeyDown={teclar}>{dias.map((d) => {
          const doDia = contas.filter((c) => c.dia === d);
          const ponta = d === selecao.de || d === fim;
          const dentro = d >= selecao.de && d <= fim;
          return (
            <button key={d} type="button" disabled={max !== undefined && d > max} data-dia={d} tabIndex={d === entrada ? 0 : -1} aria-pressed={dentro} aria-current={d === hoje ? 'date' : undefined}
              className={[!d.startsWith(folha) && 'fora', dentro && 'dentro', ponta && 'ponta', d === selecao.de && 'primeiro', d === fim && 'ultimo'].filter(Boolean).join(' ')}
              aria-label={`${porExtenso(d)} de ${d.slice(0, 4)}${doDia.length ? `. Contas em aberto: ${doDia.map((c) => c.nome).join(', ')}` : ''}`}
              title={doDia.map((c) => c.nome).join(', ') || undefined}
              onClick={() => { if (unico) { aplicar({ de: d, ate: d }); return sair(); } setSelecao(escolherDia(selecao, d)); setDia(d); }}>
              <span className="numero">{d.slice(8)}</span>
              {doDia.length > 0 && <span className="lembrete" data-cor={Math.max(0, doMes.findIndex((c) => c.dia === d)) % 3}>{doDia[0].nome}</span>}
            </button>
          );
        })}</div>
        <footer>
          <button type="button" className="botao texto" onClick={sair}>Cancelar</button>
          {unico
            ? <button type="button" className="botao secundario" onClick={() => { aplicar({ de: hoje, ate: hoje }); sair(); }}>Hoje</button>
            : <button type="button" className="botao principal" onClick={() => { aplicar({ de: selecao.de, ate: fim }); sair(); }}>Aplicar período</button>}
        </footer>
      </>}
    </Moldura>
  );
}

/** A mesma folha, com os meses no lugar dos dias. `mes` no formato AAAA-MM. */
export function CalendarioDeMeses({ mes, hoje, aplicar, fechar }: { mes: string; hoje: Data; aplicar: (mes: string) => void; fechar: () => void }) {
  const [ano, setAno] = useState(Number(mes.slice(0, 4)));
  return (
    <Moldura rotulo="Escolher o mês" focar={`[data-mes="${mes}"]`} fechar={fechar} virar={(passo) => setAno(Math.min(2100, Math.max(1950, ano + passo)))} unidade="ano" cartao={<>
      <span className="mes-do-dia">{mes.slice(0, 4)}</span>
      <p className="dia mes"><strong>{MESES[Number(mes.slice(5)) - 1]}</strong></p>
      <p className="escolha"><span>Mês em exibição</span></p>
    </>}>
      {(sair) => <>
        <header><h2 aria-live="polite">{ano}</h2></header>
        <div className="folha-de-meses" role="group" aria-label={`Meses de ${ano}`}>{MESES.map((_, i) => {
          const m = `${ano}-${String(i + 1).padStart(2, '0')}`;
          return <button key={m} type="button" data-mes={m} aria-pressed={m === mes} aria-current={hoje.startsWith(m) ? 'date' : undefined} onClick={() => { aplicar(m); sair(); }}>{nomeDoMes(`${m}-01`)}</button>;
        })}</div>
        <footer>
          <button type="button" className="botao texto" onClick={sair}>Cancelar</button>
          <button type="button" className="botao secundario" onClick={() => { aplicar(hoje.slice(0, 7)); sair(); }}>Mês atual</button>
        </footer>
      </>}
    </Moldura>
  );
}
