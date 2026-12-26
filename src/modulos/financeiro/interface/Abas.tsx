import Link from 'next/link';

export function Abas({ atual }: { atual: 'lancamentos' | 'contas' }) {
  return (
    <div className="abas">
      <Link href="/financeiro" aria-current={atual === 'lancamentos' ? 'page' : undefined}>Lançamentos</Link>
      <Link href="/financeiro/contas" aria-current={atual === 'contas' ? 'page' : undefined}>Contas a pagar</Link>
    </div>
  );
}
