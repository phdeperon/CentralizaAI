'use client';
import { useState, useTransition } from 'react';
import { explicarRelatorio } from './acoes.ts';

export function Explicacao({ mes }: { mes: string }) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [gerando, iniciar] = useTransition();
  return (
    <>
      {texto && <div className="explicacao">{texto.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button type="button" className="botao principal" disabled={gerando} onClick={() => iniciar(async () => {
        setErro('');
        try {
          const r = await explicarRelatorio(mes);
          if (r.texto) setTexto(r.texto); else setErro(r.erro ?? 'Não foi possível gerar.');
        } catch {
          setErro('Sem resposta do app. Confira se ele está aberto e tente de novo.');
        }
      })}>{gerando ? 'Gerando' : texto ? 'Gerar de novo' : 'Gerar explicação'}</button>
      <p className="nota">{texto ? 'Texto escrito por IA e não salvo. ' : ''}Envia ao Gemini só os totais por mês e por categoria, sem as descrições dos lançamentos. Use uma chave com faturamento ativo.</p>
    </>
  );
}
