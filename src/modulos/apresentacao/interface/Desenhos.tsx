import type { CSSProperties, ReactNode } from 'react';

const T = '#2a2109'; // traço dos desenhos, igual nos dois temas
const traco = { stroke: T, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Carteira = () => (
  <svg className="figura" viewBox="0 0 110 100" aria-hidden="true" {...traco}>
    <circle cx="62" cy="25" r="19" fill="#ffcb70" /><path d="M62 16v18M55 25h14" fill="none" />
    <g transform="rotate(-6 55 60)"><path d="M12 36h78a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8V38z" fill="#ff6b00" /><path d="M12 36c0-7 5-9 10-10l58-8v18" fill="#ffbd8c" /><path d="M98 54H74a10 10 0 0 0 0 20h24z" fill="#fff8ee" /><circle cx="76" cy="64" r="2.5" fill={T} /></g>
  </svg>
);

export const Caderno = () => (
  <svg className="figura" viewBox="0 0 110 100" aria-hidden="true" {...traco}>
    <g transform="rotate(7 50 50)"><rect x="24" y="12" width="60" height="78" rx="7" fill="#fff8ee" /><rect x="18" y="8" width="60" height="78" rx="7" fill="#cdebff" /><rect x="34" y="22" width="32" height="17" rx="3" fill="#fff8ee" /><path d="M40 30h20M12 20h12M12 34h12M12 48h12M12 62h12M12 76h12" fill="none" /></g>
    <g transform="rotate(28 88 60)"><path d="M82 26h12v48l-6 14-6-14z" fill="#ffcb70" /><path d="M82 34h12M82 74h12" fill="none" /></g>
  </svg>
);

/** O caderno que comemora: moeda em uma mão, lápis na outra. */
export const Mascote = () => (
  <svg className="mascote" viewBox="0 0 440 400" aria-hidden="true" {...traco} strokeWidth="4.5">
    <path d="M182 330v46h-20M250 330v46h20" className="membro" fill="none" strokeWidth="13" />
    <path d="M136 232C96 220 76 186 72 138M296 220c40-12 58-48 62-92" className="membro" fill="none" strokeWidth="13" />
    <circle cx="66" cy="78" r="42" fill="#ffcb70" /><circle cx="66" cy="78" r="29" fill="none" strokeWidth="3" /><path d="M76 66c-5-6-20-5-20 4s20 5 20 14-15 10-21 3M66 58v40" fill="none" />
    <g transform="rotate(20 366 90)"><path d="M352 28h28v88l-14 28-14-28z" fill="#ff6b00" /><path d="M352 116h28l-14 28z" fill="#ffe9cf" /><path d="M352 28v-10a8 8 0 0 1 8-8h12a8 8 0 0 1 8 8v10z" fill="#ffbd8c" /><path d="M352 42h28" fill="none" /></g>
    <circle cx="73" cy="128" r="17" fill="#fff8ee" /><circle cx="357" cy="122" r="17" fill="#fff8ee" />
    <g transform="rotate(-3 216 226)">
      <rect x="146" y="112" width="162" height="236" rx="20" fill="#fff8ee" /><rect x="134" y="104" width="162" height="236" rx="20" fill="#a9dbfa" />
      <path d="M160 105v234" fill="none" strokeWidth="3" />
      <path d="M122 136h24M122 170h24M122 204h24M122 238h24M122 272h24M122 306h24" fill="none" strokeWidth="8" />
      <path d="M184 186c4-13 20-13 24 0M244 186c4-13 20-13 24 0" fill="none" strokeWidth="6" />
      <path d="M192 212h68c0 54-68 54-68 0z" fill={T} /><path d="M206 244c10-12 30-12 40 0-10 11-30 11-40 0z" fill="#ffbd8c" stroke="none" />
      <circle cx="180" cy="212" r="9" fill="#ff8a35" stroke="none" /><circle cx="274" cy="212" r="9" fill="#ff8a35" stroke="none" />
      <path d="M258 105v52l11-9 11 9v-51" fill="#ff6b00" strokeWidth="3.5" />
      <path d="M190 292h76M190 310h48" fill="none" strokeWidth="3.5" />
    </g>
  </svg>
);

const Linha = ({ nome, feita }: { nome: string; feita?: boolean }) => <li className={feita ? 'feita' : undefined}><i />{nome}</li>;
const pontos = [[60, 50], [24, 26], [94, 20], [104, 78], [22, 88], [62, 112], [98, 124]];

/** Painéis ilustrativos do que existe no app. Não usam dados de ninguém. */
const paineis: { cor: string; corpo: ReactNode }[] = [
  { cor: 'ceu', corpo: <><b>Investimentos</b><svg viewBox="0 0 120 130" {...traco} fill="none"><path d="M8 122h104" /><path d="M10 104 34 84l20 10 26-44 30-24" stroke="#ff6b00" strokeWidth="6" /></svg></> },
  { cor: 'pessego', corpo: <><b>Contas a pagar</b><ul><Linha nome="Aluguel" feita /><Linha nome="Internet" feita /><Linha nome="Energia" /><Linha nome="Cartão" /></ul></> },
  { cor: 'ambar pautado', corpo: <><b>Ideias</b><p>Viagem</p><p>Livros</p><p>Receitas</p><p>Horta</p><p>Cursos</p></> },
  { cor: 'laranja', corpo: null },
  { cor: 'ceu direito', corpo: <><b>Ligações</b><svg viewBox="0 0 120 140" {...traco}>{pontos.slice(1).map(([x, y]) => <path key={`${x}-${y}`} d={`M60 50 ${x} ${y}`} />)}<path d="M62 112 98 124M22 88 62 112" />{pontos.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i ? 8 : 14} fill={i % 3 ? '#fff8ee' : '#ff6b00'} />)}</svg></> },
  { cor: 'mesa', corpo: <><b>Relatório do mês</b><svg viewBox="0 0 120 130" {...traco}><path d="M4 122h112" />{[[12, 62], [40, 88], [68, 46], [96, 104]].map(([x, h], i) => <rect key={x} x={x} y={122 - h} width="18" height={h} rx="4" fill={i % 2 ? '#ff6b00' : '#ffcb70'} />)}</svg></> },
  { cor: 'pessego', corpo: <><b>Extrato em PDF</b><svg viewBox="0 0 120 130" {...traco}><path d="M24 8h50l24 24v90H24z" fill="#fff8ee" /><path d="M74 8v24h24M38 52h46M38 70h46M38 88h28" fill="none" /></svg></> },
];

export const Panorama = () => (
  <div className="panorama" aria-hidden="true">
    <div className="cilindro">{paineis.map((p, i) => <div key={i} className={`painel-curvo ${p.cor}`} style={{ '--giro': `${(3 - i) * 15}deg` } as CSSProperties}>{p.corpo}</div>)}</div>
  </div>
);
