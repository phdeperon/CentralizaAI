'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icone, type NomeDoIcone } from './Icone.tsx';

const itens: { href: string; nome: string; curto: string; icone: NomeDoIcone; tambem?: string }[] = [
  { href: '/inicio', nome: 'Início', curto: 'Início', icone: 'inicio' },
  { href: '/financeiro', nome: 'Meu Financeiro', curto: 'Financeiro', icone: 'financeiro' },
  { href: '/hub', nome: 'Meu Hub', curto: 'Hub', icone: 'hub', tambem: '/cerebro' },
];

export function Navegacao() {
  const rota = usePathname();
  return (
    <nav aria-label="Seções">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} data-passagem={i.href === '/inicio' ? 'o Início' : i.nome} aria-current={rota === i.href || rota === i.tambem || rota.startsWith(`${i.href}/`) ? 'page' : undefined}>
          <Icone nome={i.icone} /><span className="longo">{i.nome}</span><span className="curto" aria-hidden="true">{i.curto}</span>
        </Link>
      ))}
    </nav>
  );
}
