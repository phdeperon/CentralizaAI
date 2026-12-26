import { exigirSessao } from '../../../compartilhado/infraestrutura/sessao.ts';
import { TelaInicio } from '../../../modulos/inicio/index.ts';

export default async function Pagina() {
  await exigirSessao();
  return <TelaInicio />;
}
