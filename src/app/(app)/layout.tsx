import { cookies } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { exigirSessao } from '../../compartilhado/infraestrutura/sessao.ts';
import { BotaoDeTema } from '../../compartilhado/interface/BotaoDeTema.tsx';
import { Icone } from '../../compartilhado/interface/Icone.tsx';
import { Navegacao } from '../../compartilhado/interface/Navegacao.tsx';
import { lerTema } from '../../compartilhado/interface/tema.ts';
import { sair } from '../entrar/acoes.ts';

export default async function Layout({ children }: { children: ReactNode }) {
  await exigirSessao();
  return (
    <div className="moldura">
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <header className="navbar"><Link href="/" className="marca" title="Ver a página de apresentação">CentralizaAI</Link><Navegacao /><div className="lado"><BotaoDeTema escolhido={lerTema((await cookies()).get('tema')?.value)} /><form action={sair}><button><Icone nome="sair" />Sair</button></form></div></header>
      <main id="conteudo">{children}</main>
    </div>
  );
}
