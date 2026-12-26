import { album } from '../../../compartilhado/infraestrutura/imagens.ts';
import { temSessao } from '../../../compartilhado/infraestrutura/sessao.ts';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await temSessao())) return new Response(null, { status: 401 });
  const imagem = album.ler((await params).id);
  if (!imagem) return new Response(null, { status: 404 });
  // Cada imagem nova tem outro endereço, por isso esta nunca muda.
  return new Response(new Uint8Array(imagem.dados), { headers: { 'Content-Type': imagem.tipo, 'Cache-Control': 'private, max-age=31536000, immutable' } });
}
