'use client';
import { useState, useTransition } from 'react';
import { importarExtrato } from './acoes.ts';

export function EnviarExtrato() {
  const [erro, setErro] = useState('');
  const [enviando, iniciar] = useTransition();
  return (
    <form className="enviar" onSubmit={(e) => {
      e.preventDefault();
      const formulario = e.currentTarget;
      const dados = new FormData(formulario);
      const pdf = dados.get('pdf') as File;
      if (pdf.size > 10 * 1024 * 1024) return setErro('O PDF passa de 10 MB. Exporte um período menor.');
      setErro('');
      iniciar(async () => {
        try {
          const r = await importarExtrato(dados);
          if (r.erro) setErro(r.erro); else formulario.reset();
        } catch {
          setErro('Sem resposta do app. Confira se ele está aberto e tente de novo.');
        }
      });
    }}>
      <label className="campo">Extrato em PDF<input type="file" name="pdf" accept="application/pdf,.pdf" required /></label>
      <label className="autorizar"><input type="checkbox" name="autorizo" value="sim" required />
        <span>Minha chave tem faturamento ativo, e autorizo o envio deste PDF inteiro ao Gemini, do Google.</span></label>
      <button className="botao principal" disabled={enviando}>{enviando ? 'Lendo o extrato' : 'Enviar e ler'}</button>
      {enviando && <p role="status" className="nota">Isso pode levar alguns minutos. Mantenha esta página aberta.</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </form>
  );
}
