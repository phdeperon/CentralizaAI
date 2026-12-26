'use client';
import { useEffect } from 'react';

const CARDS = '.quadro, .numeros > div, .contas > li, .vitrine > li, .revisao > li, .tabela:not([data-parada]), .vazio, .enviar, .leitura-ia, .avisos, .acesso > div';

/** Anima em 3D o card sob o mouse, menos as tabelas com `data-parada`. O card vai até uma posição fixa e fica nela, sem seguir o mouse.
 * Funciona também com as animações do sistema desligadas, a pedido do dono do app. */
export function Inclinacao() {
  useEffect(() => {
    let card: HTMLElement | null = null;
    let rolouEm = -Infinity;
    let ultimo = { x: -1, y: -1 };

    const soltar = () => {
      card?.removeAttribute('data-inclinado');
      card = null;
    };
    const rolar = () => {
      rolouEm = performance.now();
      soltar();
    };
    const mover = (e: PointerEvent) => {
      // Ao rolar, o navegador avisa que o card sob o mouse mudou, mesmo com o mouse parado. Só o movimento real anima.
      const parado = e.clientX === ultimo.x && e.clientY === ultimo.y;
      ultimo = { x: e.clientX, y: e.clientY };
      if (parado || performance.now() - rolouEm < 150) return;
      const alvo = e.target instanceof Element ? e.target : null;
      const novo = e.pointerType === 'mouse' && !alvo?.closest('dialog') ? alvo?.closest<HTMLElement>(CARDS) ?? null : null;
      // Quem está preenchendo um campo do card não deve vê-lo se mexer.
      if (!novo || (novo.contains(document.activeElement) && document.activeElement!.matches('input, select, textarea'))) return soltar();
      if (novo === card) return;
      soltar();
      card = novo;
      // Quanto maior o card, menor o ângulo.
      novo.style.setProperty('--giro-x', `${Math.min(4.5, 950 / novo.offsetHeight)}deg`);
      novo.style.setProperty('--giro-y', `${-Math.min(4.5, 1500 / novo.offsetWidth)}deg`);
      novo.setAttribute('data-inclinado', '');
    };

    document.addEventListener('pointermove', mover);
    document.documentElement.addEventListener('pointerleave', soltar);
    addEventListener('scroll', rolar, true);
    return () => {
      soltar();
      document.removeEventListener('pointermove', mover);
      document.documentElement.removeEventListener('pointerleave', soltar);
      removeEventListener('scroll', rolar, true);
    };
  }, []);
  return null;
}
