import Link from 'next/link';

const ABAS = {
  lancamentos: ['/financeiro', 'Lançamentos'],
  contas: ['/financeiro/contas', 'Contas a pagar'],
  assinaturas: ['/financeiro/assinaturas', 'Minhas assinaturas'],
  investimentos: ['/financeiro/investimentos', 'Investimentos'],
  importar: ['/financeiro/importar', 'Importar extrato'],
  relatorios: ['/financeiro/relatorios', 'Relatórios'],
} as const;

export function Abas({ atual }: { atual: keyof typeof ABAS }) {
  return (
    <div className="abas">
      {Object.entries(ABAS).map(([id, [href, nome]]) => <Link key={id} href={href} aria-current={id === atual ? 'page' : undefined}>{nome}</Link>)}
    </div>
  );
}
