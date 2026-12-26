import { exigirSessao } from '../../../../compartilhado/infraestrutura/sessao.ts';
import { TelaContas, type ParametrosDeContas } from '../../../../modulos/financeiro/index.ts';

export default async function Pagina({ searchParams }: { searchParams: Promise<ParametrosDeContas> }) {
  await exigirSessao();
  return <TelaContas {...await searchParams} />;
}
