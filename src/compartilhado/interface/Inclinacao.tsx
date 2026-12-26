'use client';
import { useEffect } from 'react';

const CARDS = '.quadro, .numeros > div, .contas > li, .revisao > li, .tabela:not([data-parada]), .vazio, .enviar, .leitura-ia, .avisos, .acesso > div';

/** Inclina em 3D o card sob o mouse, menos as tabelas com `data-parada`. Um único ouvinte atende a todos os cards, de qualquer tela.
 * Funciona também com as animações do sistema desligadas, a pedido do dono do app. */
export function Inclinacao() {
  useEffect(() => {
    let card: HTMLElement | null = null;
    let area = new DOMRect();
    let quadro = 0;

    const soltar = () => {
      cancelAnimationFrame(quadro);
      card?.removeAttribute('data-inclinado');
      card = null;
    };
    const mover = (e: PointerEvent) => {
      const alvo = e.target instanceof Element ? e.target : null;
      const novo = e.pointerType === 'mouse' && !alvo?.closest('dialog') ? alvo?.closest<HTMLElement>(CARDS) ?? null : null;
      // Quem está preenchendo um campo do card não deve vê-lo se mexer.
      if (!novo || (novo.contains(document.activeElement) && document.activeElement!.matches('input, select, textarea'))) return soltar();
      if (novo !== card) {
        soltar();
        card = novo;
        area = novo.getBoundingClientRect();
      }
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        const x = Math.min(1, Math.max(0, (e.clientX - area.left) / area.width));
        const y = Math.min(1, Math.max(0, (e.clientY - area.top) / area.height));
        // O lado sob o mouse vem para a frente. Quanto maior o card, menor o ângulo.
        novo.style.setProperty('--giro-x', `${(y * 2 - 1) * Math.min(9, 1900 / area.height)}deg`);
        novo.style.setProperty('--giro-y', `${(1 - x * 2) * Math.min(9, 3000 / area.width)}deg`);
        novo.style.setProperty('--luz', `${x * 100}% ${y * 100}%`);
        novo.setAttribute('data-inclinado', '');
      });
    };

    document.addEventListener('pointermove', mover);
    document.documentElement.addEventListener('pointerleave', soltar);
    addEventListener('scroll', soltar, true);
    return () => {
      soltar();
      document.removeEventListener('pointermove', mover);
      document.documentElement.removeEventListener('pointerleave', soltar);
      removeEventListener('scroll', soltar, true);
    };
  }, []);
  return null;
}
