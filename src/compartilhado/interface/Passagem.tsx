'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';

/** Tempo mínimo da animação. Se a página demorar mais, a animação continua até ela abrir. */
const ESPERA = 900;
const SAIDA = 220;

/** Mostra o carregamento ao clicar em links marcados com `data-passagem`, que traz o nome do destino. */
export function Passagem() {
  const router = useRouter();
  const [abrindo, iniciar] = useTransition();
  const [destino, setDestino] = useState('');
  const [fase, setFase] = useState<'parada' | 'espera' | 'indo' | 'saindo'>('parada');
  const ocupada = useRef(false);

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    const clicar = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-passagem]') : null;
      // Abrir em outra aba continua sendo do navegador.
      if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (ocupada.current || link.pathname === location.pathname && !link.search && !location.search) return;
      ocupada.current = true;
      setDestino(link.dataset.passagem ?? '');
      setFase('espera');
      relogio = setTimeout(() => {
        setFase('indo');
        iniciar(() => router.push(link.pathname + link.search));
      }, ESPERA);
    };
    const cancelar = () => { clearTimeout(relogio); ocupada.current = false; setFase('parada'); };
    // Na captura, para chegar antes do clique do próprio Link, que respeita o preventDefault.
    addEventListener('click', clicar, true);
    addEventListener('popstate', cancelar);
    return () => { clearTimeout(relogio); removeEventListener('click', clicar, true); removeEventListener('popstate', cancelar); };
  }, [router]);

  useEffect(() => {
    if (fase === 'indo' && !abrindo) { ocupada.current = false; setFase('saindo'); }
    if (fase !== 'saindo') return;
    const fim = setTimeout(() => setFase('parada'), SAIDA);
    return () => clearTimeout(fim);
  }, [fase, abrindo]);

  return (
    <div role="status">
      {fase !== 'parada' && (
        <div className="passagem" data-saindo={fase === 'saindo' || undefined}>
          <div className="folheando" aria-hidden="true"><i /><i /><i /></div>
          <p>Abrindo {destino}</p>
        </div>
      )}
    </div>
  );
}
