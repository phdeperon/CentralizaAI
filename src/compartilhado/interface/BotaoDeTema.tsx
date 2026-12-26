'use client';
import { useEffect, useState } from 'react';
import { Icone } from './Icone.tsx';
import type { Tema } from './tema.ts';

/** Enquanto nada é escolhido, vale o tema do sistema. A escolha fica guardada neste navegador. */
export function BotaoDeTema({ escolhido }: { escolhido?: Tema }) {
  const [tema, setTema] = useState<Tema>(escolhido ?? 'claro');
  useEffect(() => {
    if (escolhido) return;
    const sistema = matchMedia('(prefers-color-scheme: dark)');
    const seguir = () => { if (!document.documentElement.dataset.tema) setTema(sistema.matches ? 'escuro' : 'claro'); };
    seguir();
    sistema.addEventListener('change', seguir);
    return () => sistema.removeEventListener('change', seguir);
  }, [escolhido]);

  const outro: Tema = tema === 'claro' ? 'escuro' : 'claro';
  return (
    <button type="button" aria-label={`Usar tema ${outro}`} title={`Usar tema ${outro}`} onClick={() => {
      document.documentElement.dataset.tema = outro;
      document.cookie = `tema=${outro}; path=/; max-age=31536000; samesite=strict`;
      setTema(outro);
    }}><Icone nome={outro === 'escuro' ? 'lua' : 'sol'} /><span className="nome-do-tema">Tema {outro}</span></button>
  );
}
