import type { ReactNode } from 'react';
import type { Resposta } from './acao.ts';
import { Dialogo } from './Dialogo.tsx';

type Props = { id: string; nome: string; acao: (d: FormData) => Promise<Resposta>; children?: ReactNode };

export function Excluir({ id, nome, acao, children }: Props) {
  return (
    <Dialogo rotulo="Excluir" nome={`Excluir ${nome}`} titulo={`Excluir “${nome}”?`} acao={acao} confirmar="Excluir" estilo="perigo">
      <input type="hidden" name="id" defaultValue={id} />
      {children}
      <p>Esta exclusão não pode ser desfeita.</p>
    </Dialogo>
  );
}
