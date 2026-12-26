import { exigirSessao } from '../../../../compartilhado/infraestrutura/sessao.ts';
import { TelaPerfumes } from '../../../../modulos/perfumes/index.ts';

export default async function Pagina() {
  await exigirSessao();
  return <TelaPerfumes />;
}
