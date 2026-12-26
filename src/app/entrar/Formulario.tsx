'use client';
import { useActionState } from 'react';
import { criarSenha, entrar } from './acoes.ts';

export function Formulario({ primeiraVez }: { primeiraVez: boolean }) {
  const [estado, acao, enviando] = useActionState(primeiraVez ? criarSenha : entrar, {});
  return (
    <form action={acao}>
      <label className="campo">Senha<input type="password" name="senha" required autoFocus minLength={primeiraVez ? 8 : undefined} maxLength={200} autoComplete={primeiraVez ? 'new-password' : 'current-password'} /></label>
      {primeiraVez && <label className="campo">Repita a senha<input type="password" name="repetir" required maxLength={200} autoComplete="new-password" /></label>}
      {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
      <button className="botao principal" disabled={enviando}>{primeiraVez ? 'Criar senha' : 'Entrar'}</button>
    </form>
  );
}
