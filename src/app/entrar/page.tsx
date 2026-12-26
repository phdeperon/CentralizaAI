import { redirect } from 'next/navigation';
import { senhaCriada, temSessao } from '../../compartilhado/infraestrutura/sessao.ts';
import { Formulario } from './Formulario.tsx';

export default async function Pagina() {
  if (await temSessao()) redirect('/inicio');
  const primeiraVez = !senhaCriada();
  return (
    <main className="acesso"><div>
      <h1>CentralizaAI</h1>
      <p>{primeiraVez ? 'Crie a senha que vai proteger suas anotações e finanças. Guarde-a bem: ainda não há como recuperá-la pelo app.' : 'Digite sua senha para continuar.'}</p>
      <Formulario primeiraVez={primeiraVez} />
    </div><span className="letreiro" aria-hidden="true">CentralizaAI</span></main>
  );
}
