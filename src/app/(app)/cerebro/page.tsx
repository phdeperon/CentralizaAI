import { exigirSessao } from '../../../compartilhado/infraestrutura/sessao.ts';
import { TelaCerebro, type ParametrosDoCerebro } from '../../../modulos/cerebro/index.ts';

export default async function Pagina({ searchParams }: { searchParams: Promise<ParametrosDoCerebro> }) {
  await exigirSessao();
  return <TelaCerebro {...await searchParams} />;
}
