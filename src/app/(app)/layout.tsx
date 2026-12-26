import type { ReactNode } from 'react';
import { exigirSessao } from '../../compartilhado/infraestrutura/sessao.ts';
import { Navegacao } from '../../compartilhado/interface/Navegacao.tsx';
import { sair } from '../entrar/acoes.ts';

export default async function Layout({ children }: { children: ReactNode }) {
  await exigirSessao();
  return (
    <div className="moldura">
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <aside><span className="marca">CentralizaAI</span><Navegacao /><form action={sair}><button>Sair</button></form></aside>
      <main id="conteudo">{children}</main>
    </div>
  );
}
