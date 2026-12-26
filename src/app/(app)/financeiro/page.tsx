import { exigirSessao } from '../../../compartilhado/infraestrutura/sessao.ts';
import { TelaLancamentos, type Parametros } from '../../../modulos/financeiro/index.ts';

export default async function Pagina({ searchParams }: { searchParams: Promise<Parametros> }) {
  await exigirSessao();
  return <TelaLancamentos {...await searchParams} />;
}
