'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const itens = [
  { href: '/', nome: 'Início', curto: 'Início' },
  { href: '/financeiro', nome: 'Meu Financeiro', curto: 'Financeiro' },
  { href: '/financeiro/investimentos', nome: 'Investimentos', curto: 'Investir', dentro: true },
  { href: '/cerebro', nome: 'Meu Segundo Cérebro', curto: 'Cérebro' },
];

export function Navegacao() {
  const rota = usePathname();
  const ativo = itens.filter((i) => rota === i.href || (i.href !== '/' && rota.startsWith(`${i.href}/`))).at(-1);
  return (
    <nav aria-label="Seções">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} className={i.dentro ? 'dentro' : undefined} aria-current={i === ativo ? 'page' : undefined}>
          <span className="longo">{i.nome}</span><span className="curto" aria-hidden="true">{i.curto}</span>
        </Link>
      ))}
    </nav>
  );
}
