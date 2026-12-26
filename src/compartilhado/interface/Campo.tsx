import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { rotulo: string; sugestoes?: string[] };

export function Campo({ rotulo, sugestoes, ...resto }: Props) {
  const lista = sugestoes && `lista-${resto.name}`;
  return (
    <label className="campo">{rotulo}
      <input required maxLength={120} autoComplete="off" list={lista} {...resto} />
      {sugestoes && <datalist id={lista}>{sugestoes.map((s) => <option key={s} value={s} />)}</datalist>}
    </label>
  );
}
