'use client';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState, useTransition, type ReactNode } from 'react';
import type { Resposta } from './acao.ts';

type Props = {
  rotulo: string;
  nome?: string;
  titulo: string;
  acao: (dados: FormData) => Promise<Resposta>;
  confirmar?: string;
  estilo?: 'principal' | 'secundario' | 'texto' | 'perigo';
  children: ReactNode;
};

/** Botão que abre um formulário. O que foi digitado continua lá quando há erro. */
export function Dialogo({ rotulo, nome, titulo, acao, confirmar = 'Salvar', estilo = 'secundario', children }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState('');
  const [enviando, iniciar] = useTransition();
  const router = useRouter();
  const id = useId();

  return (
    <>
      <button type="button" className={`botao ${estilo}`} aria-label={nome} onClick={() => { setErro(''); janela.current?.showModal(); }}>{rotulo}</button>
      <dialog ref={janela} aria-labelledby={id}>
        <form onSubmit={(e) => {
          e.preventDefault();
          const formulario = e.currentTarget;
          const dados = new FormData(formulario);
          iniciar(async () => {
            try {
              const r = await acao(dados);
              if (r?.erro) return setErro(r.erro);
              janela.current?.close();
              formulario.reset();
              if (r?.ir) router.push(r.ir);
            } catch {
              setErro('Sem resposta do app. Confira se ele está aberto e tente de novo.');
            }
          });
        }}>
          <h2 id={id}>{titulo}</h2>
          {children}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="acoes">
            <button type="button" className="botao secundario" onClick={() => janela.current?.close()}>Cancelar</button>
            <button type="submit" className={`botao ${estilo === 'perigo' ? 'perigo-cheio' : 'principal'}`} disabled={enviando}>{enviando ? 'Aguarde' : confirmar}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
