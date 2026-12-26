import { cookies } from 'next/headers';
import { lerTema } from '../compartilhado/interface/tema.ts';
import { TelaApresentacao } from '../modulos/apresentacao/index.ts';

/** Página pública: não consulta nem mostra nenhum dado guardado. */
export default async function Pagina() {
  return <TelaApresentacao tema={lerTema((await cookies()).get('tema')?.value)} />;
}
