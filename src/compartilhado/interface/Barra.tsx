type Props = { nome: string; valor: string; percentual: number; tinta?: boolean };

export function Barra({ nome, valor, percentual, tinta }: Props) {
  return (
    <div className="barra">
      <span>{nome}</span><strong>{valor}</strong>
      <div aria-hidden="true"><i className={tinta ? 'tinta' : undefined} style={{ width: `${percentual}%` }} /></div>
    </div>
  );
}
