'use client';
import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';

const Contexto = createContext({ ampliado: false, ampliar: (_: boolean) => {} });
export const useEspaco = () => useContext(Contexto);

type Props = { nota?: string; nova: boolean; arvore: ReactNode; children: ReactNode };

/** Árvore à esquerda e conteúdo à direita. Ampliado, o conteúdo ocupa a janela inteira. */
export function Espaco({ nota, nova, arvore, children }: Props) {
  const [ampliado, ampliar] = useState(nova);

  // Anotação recém-criada abre ampliada só uma vez: recarregar a página não repete.
  useLayoutEffect(() => {
    if (!nova) return;
    ampliar(true);
    const url = new URL(location.href);
    url.searchParams.delete('nova');
    history.replaceState(null, '', url);
  }, [nota, nova]);

  useEffect(() => {
    if (!ampliado) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.isComposing && !document.querySelector('dialog[open]')) ampliar(false);
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [ampliado]);

  return (
    <Contexto value={{ ampliado, ampliar }}>
      <div className={`cofre ${ampliado ? 'ampliado' : ''} ${nota ? 'com-nota' : ''}`}>
        {arvore}
        <section className="painel" aria-label={nota ? 'Anotação aberta' : 'Grafo das anotações'}>{children}</section>
      </div>
    </Contexto>
  );
}

export function BotaoAmpliar() {
  const { ampliado, ampliar } = useEspaco();
  return (
    <button type="button" className="botao claro" onClick={() => ampliar(!ampliado)}>
      <Icone nome={ampliado ? 'reduzir' : 'ampliar'} />{ampliado ? 'Reduzir' : 'Ampliar'}
    </button>
  );
}
