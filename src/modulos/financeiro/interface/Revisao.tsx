'use client';
import { useRef, useState, useTransition } from 'react';
import { paraCampo } from '../../../compartilhado/dominio/dinheiro.ts';
import { Excluir } from '../../../compartilhado/interface/Excluir.tsx';
import type { Proposta } from '../dominio/extrato.ts';
import { confirmarPropostas, descartarProposta } from './acoes.ts';
import { CampoData } from './CampoData.tsx';

type Item = Proposta & { duplicado?: string };

export function Revisao({ propostas, categorias }: { propostas: Item[]; categorias: string[] }) {
  const lista = useRef<HTMLUListElement>(null);
  const [erro, setErro] = useState('');
  const [enviando, iniciar] = useTransition();
  const seguros = propostas.filter((p) => !p.duplicado);
  const repetidos = propostas.length - seguros.length;

  const confirmar = (formularios: HTMLFormElement[]) => {
    if (!formularios.every((f) => f.reportValidity())) return;
    const itens = formularios.map((f) => Object.fromEntries(new FormData(f)) as unknown as Parameters<typeof confirmarPropostas>[0][number]);
    iniciar(async () => {
      try {
        setErro((await confirmarPropostas(itens)).erro ?? '');
      } catch {
        setErro('Sem resposta do app. Confira se ele está aberto e tente de novo.');
      }
    });
  };

  return (
    <>
      {seguros.length > 0 && (
        <div className="botoes">
          <button type="button" className="botao principal" disabled={enviando}
            onClick={() => confirmar([...lista.current!.querySelectorAll<HTMLFormElement>('form[data-seguro]')])}>
            {repetidos ? `Confirmar ${seguros.length === 1 ? 'o único' : `os ${seguros.length}`} sem duplicidade` : `Confirmar todos (${seguros.length})`}
          </button>
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <ul className="revisao" ref={lista}>{propostas.map((p) => (
        <li key={p.id} className={p.duplicado ? 'repetido' : undefined}>
          <form id={`p-${p.id}`} data-seguro={p.duplicado ? undefined : ''} onSubmit={(e) => { e.preventDefault(); confirmar([e.currentTarget]); }}>
            <input type="hidden" name="id" value={p.id} />
            <CampoData rotulo="Data" name="data" defaultValue={p.data} />
            <label className="campo larga">Descrição<input name="descricao" required maxLength={120} defaultValue={p.descricao} /></label>
            <label className="campo">Tipo<select name="tipo" defaultValue={p.tipo}><option value="saida">Saída</option><option value="entrada">Entrada</option></select></label>
            <label className="campo">Categoria<input name="categoria" required maxLength={120} list="categorias-revisao" defaultValue={p.categoria} /></label>
            <label className="campo">Valor (R$)<input name="valor" required inputMode="decimal" placeholder="Não lido" defaultValue={p.centavos === null ? '' : paraCampo(p.centavos)} /></label>
          </form>
          {p.duplicado && <p className="erro">{p.duplicado}.</p>}
          <div className="botoes">
            <button form={`p-${p.id}`} className="botao texto" disabled={enviando} aria-label={`Confirmar ${p.descricao}`}>Confirmar</button>
            <Excluir id={p.id} nome={p.descricao || 'lançamento sem descrição'} acao={descartarProposta} />
          </div>
        </li>
      ))}</ul>
      <datalist id="categorias-revisao">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
    </>
  );
}
