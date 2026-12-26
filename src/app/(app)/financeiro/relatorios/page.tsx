import { exigirSessao } from '../../../../compartilhado/infraestrutura/sessao.ts';
import { TelaRelatorios } from '../../../../modulos/financeiro/index.ts';

export default async function Pagina({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirSessao();
  return <TelaRelatorios mes={(await searchParams).mes} />;
}
