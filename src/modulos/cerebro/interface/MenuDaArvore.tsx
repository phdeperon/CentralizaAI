'use client';
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Campo } from '../../../compartilhado/interface/Campo.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { criarAnotacao, criarPasta } from './acoes.ts';

/** Onde o menu foi aberto. Pasta vazia é a raiz das anotações. */
export type Local = { x: number; y: number; pasta: string; origem: HTMLElement | null };
type Props = { local: Local | null; pasta: string; fechar: () => void; aoCriarEm: (pasta: string) => void };

export function MenuDaArvore({ local, pasta, fechar, aoCriarEm }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const anotacao = useRef<HTMLDialogElement>(null);
  const novaPasta = useRef<HTMLDialogElement>(null);
  const lugar = pasta ? `Dentro de ${pasta.replaceAll('/', ' / ')}` : 'Fora de qualquer pasta';

  useLayoutEffect(() => {
    const el = menu.current!;
    if (!local) return;
    el.showPopover();
    el.style.left = `${Math.max(8, Math.min(local.x, innerWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(local.y, innerHeight - el.offsetHeight - 8))}px`;
    el.querySelector('button')!.focus();
    return () => el.hidePopover();
  }, [local]);

  useEffect(() => {
    if (!local) return;
    const fora = (e: Event) => { if (!menu.current!.contains(e.target as Node)) fechar(); };
    addEventListener('pointerdown', fora, true);
    addEventListener('scroll', fechar, true);
    addEventListener('resize', fechar);
    return () => {
      removeEventListener('pointerdown', fora, true);
      removeEventListener('scroll', fechar, true);
      removeEventListener('resize', fechar);
    };
  }, [local]);

  const teclas = (e: KeyboardEvent) => {
    const itens = [...menu.current!.querySelectorAll('button')];
    const i = itens.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') itens[(i + 1) % itens.length].focus();
    else if (e.key === 'ArrowUp') itens.at(i - 1)!.focus();
    else if (e.key === 'Escape' || e.key === 'Tab') { fechar(); local?.origem?.focus(); } else return;
    e.preventDefault();
  };
  const escolher = (janela: HTMLDialogElement | null) => {
    fechar();
    aoCriarEm(pasta);
    janela!.querySelector('form')!.reset();
    janela!.showModal();
  };

  return (
    <>
      <div ref={menu} popover="manual" role="menu" aria-label={`Criar. ${lugar}`} className="menu" onKeyDown={teclas} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
        <p>{lugar}</p>
        <button type="button" role="menuitem" onClick={() => escolher(anotacao.current)}><Icone nome="novaNota" />Nova anotação</button>
        <button type="button" role="menuitem" onClick={() => escolher(novaPasta.current)}><Icone nome="novaPasta" />Nova pasta</button>
      </div>
      <Dialogo controle={anotacao} rotulo="Nova anotação" titulo="Nova anotação" acao={criarAnotacao} confirmar="Criar">
        <input type="hidden" name="pasta" value={pasta} /><Campo rotulo="Nome" name="nome" maxLength={100} /><p>{lugar}</p>
      </Dialogo>
      <Dialogo controle={novaPasta} rotulo="Nova pasta" titulo="Nova pasta" acao={criarPasta} confirmar="Criar">
        <input type="hidden" name="pasta" value={pasta} /><Campo rotulo="Nome" name="nome" maxLength={100} /><p>{lugar}</p>
      </Dialogo>
    </>
  );
}
