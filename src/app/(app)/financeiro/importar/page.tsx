import { exigirSessao } from '../../../../compartilhado/infraestrutura/sessao.ts';
import { TelaImportar } from '../../../../modulos/financeiro/index.ts';

export default async function Pagina() {
  await exigirSessao();
  return <TelaImportar />;
}
