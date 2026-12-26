import { exigirSessao } from '../../../../compartilhado/infraestrutura/sessao.ts';
import { TelaInvestimentos } from '../../../../modulos/financeiro/index.ts';

export default async function Pagina() {
  await exigirSessao();
  return <TelaInvestimentos />;
}
