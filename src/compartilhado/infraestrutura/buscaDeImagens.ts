import { ErroDeValidacao } from '../dominio/erros.ts';
import { identificar, maisParecidos, type Sugestao } from '../dominio/imagem.ts';

// Serviços públicos, sem chave. Só o nome digitado é enviado.
const EPOCA = 'https://www.epocacosmeticos.com.br/api/catalog_system/pub/products/search';
const BELEZA_ABERTA = 'https://world.openbeautyfacts.org/cgi/search.pl';
const LOJA_DE_APPS = 'https://itunes.apple.com/search';
/** As imagens só são baixadas destes endereços, mesmo que a resposta traga outros. */
const PERMITIDOS = /(^|\.)(vteximg\.com\.br|vtexassets\.com|openbeautyfacts\.org|mzstatic\.com)$/;
const QUANTAS = 6;

type Achado = { nome: string; endereco: string };
type Buscar = typeof fetch;

export function criarBuscaDeImagens(buscar: Buscar = fetch) {
  const pedir = (url: string) => buscar(url, { redirect: 'error', headers: { 'User-Agent': 'CentralizaAI' }, signal: AbortSignal.timeout(8000) });

  async function consultar(url: string, busca: Record<string, string>, ler: (dados: any) => Achado[]): Promise<Achado[]> {
    const resposta = await pedir(`${url}?${new URLSearchParams(busca)}`);
    if (!resposta.ok) throw new Error(`A busca de imagens respondeu ${resposta.status}`);
    return ler(await resposta.json()).filter((a) => a.nome && a.endereco);
  }

  async function baixar({ nome, endereco }: Achado): Promise<Sugestao[]> {
    try {
      const url = new URL(endereco);
      if (url.protocol !== 'https:' || !PERMITIDOS.test(url.hostname)) return [];
      const resposta = await pedir(url.href);
      if (!resposta.ok) return [];
      const { tipo, dados } = identificar(new Uint8Array(await resposta.arrayBuffer()));
      return [{ nome, imagem: `data:${tipo};base64,${Buffer.from(dados).toString('base64')}` }];
    } catch {
      return [];
    }
  }

  /** Uma fonte fora do ar não impede as outras. Só há erro quando nenhuma responde. */
  async function reunir(nome: string, fontes: Promise<Achado[]>[], aceitarParte = false): Promise<Sugestao[]> {
    const respostas = await Promise.allSettled(fontes);
    const boas = respostas.filter((r) => r.status === 'fulfilled');
    if (!boas.length) throw new ErroDeValidacao('A busca de imagens não respondeu. Confira sua internet ou envie uma imagem do computador.');
    const achados = maisParecidos(nome, boas.flatMap((r) => r.value), aceitarParte);
    return (await Promise.all(achados.slice(0, QUANTAS).map(baixar))).flat();
  }

  return {
    perfumes: (nome: string) => reunir(nome, [
      consultar(EPOCA, { ft: nome, _from: '0', _to: '11' }, (d) => d.map((p: any) => ({
        // Pede à loja a versão de 500 pixels, em vez da original.
        nome: String(p.productName ?? ''), endereco: String(p.items?.[0]?.images?.[0]?.imageUrl ?? '').replace(/\/ids\/(\d+)\//, '/ids/$1-500-500/'),
      }))),
      consultar(BELEZA_ABERTA, { search_simple: '1', action: 'process', json: '1', page_size: '8', fields: 'product_name,brands,image_front_url', search_terms: nome },
        (d) => d.products.map((p: any) => ({ nome: [p.brands, p.product_name].filter(Boolean).join(' '), endereco: String(p.image_front_url ?? '') }))),
    ]),
    aplicativos: (nome: string) => reunir(nome, [
      consultar(LOJA_DE_APPS, { entity: 'software', country: 'br', limit: '12', term: nome },
        (d) => d.results.map((a: any) => ({ nome: String(a.trackName ?? ''), endereco: String(a.artworkUrl512 ?? a.artworkUrl100 ?? '') }))),
    ], true),
  };
}
export const buscaDeImagens = criarBuscaDeImagens();
