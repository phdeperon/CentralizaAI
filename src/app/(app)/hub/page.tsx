import { exigirSessao } from '../../../compartilhado/infraestrutura/sessao.ts';
import { TelaHub } from '../../../modulos/hub/index.ts';

export default async function Pagina() {
  await exigirSessao();
  return <TelaHub />;
}
