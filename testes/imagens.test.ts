import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identificar, lerImagem, maisParecidos } from '../src/compartilhado/dominio/imagem.ts';
import { abrirBanco } from '../src/compartilhado/infraestrutura/banco.ts';
import { criarBuscaDeImagens } from '../src/compartilhado/infraestrutura/buscaDeImagens.ts';
import { criarAlbum } from '../src/compartilhado/infraestrutura/imagens.ts';
import { criarPerfumes } from '../src/modulos/perfumes/aplicacao/casosDeUso.ts';
import { repositorioSqlite } from '../src/modulos/perfumes/infraestrutura/repositorioSqlite.ts';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const emTexto = (b: Uint8Array) => `data:image/png;base64,${Buffer.from(b).toString('base64')}`;

function montar() {
  const banco = abrirBanco(':memory:');
  let n = 0;
  return {
    p: criarPerfumes({ repositorio: repositorioSqlite(() => banco), album: criarAlbum(() => banco), novoId: () => String(++n) }),
    imagens: () => (banco.prepare('SELECT count(*) AS n FROM imagens').get() as { n: number }).n,
  };
}

test('só aceita imagens de verdade, pelo conteúdo', () => {
  assert.equal(lerImagem(emTexto(PNG)).tipo, 'image/png');
  assert.throws(() => lerImagem('data:image/svg+xml;base64,PHN2Zz4='), /PNG, JPG ou WebP/);
  assert.throws(() => lerImagem('https://exemplo.com/a.png'), /não pôde ser lida/);
  assert.throws(() => identificar(new Uint8Array([...PNG, ...new Uint8Array(3 * 1024 * 1024)])), /grande demais/);
});

test('escolhe os resultados mais parecidos com o nome', () => {
  const nomes = (nome: string, lista: string[], parte = false) => maisParecidos(nome, lista.map((n) => ({ nome: n })), parte).map((a) => a.nome);
  assert.deepEqual(nomes('sauvage dior', ['Kit Presente Sauvage Dior com Sacola', 'Perfume Sauvage Dior Masculino EDT 100ml', 'Perfume Blue']), ['Perfume Sauvage Dior Masculino EDT 100ml', 'Kit Presente Sauvage Dior com Sacola']);
  assert.deepEqual(nomes('youtube premium', ['YouTube', 'Spotify: músicas'], true), ['YouTube']);
  assert.deepEqual(nomes('icloud', ['Google', 'Mail'], true), []);
  assert.deepEqual(nomes('Água de Cheiro', ['Agua de Cheiro Clássico']), ['Agua de Cheiro Clássico']);
});

test('perfume guarda, troca e remove a foto sem deixar sobras', () => {
  const { p, imagens } = montar();
  p.salvar({ nome: ' Malbec ', preco: '199,90', imagem: emTexto(PNG) });
  const [um] = p.consultar().itens;
  assert.deepEqual([um.nome, um.centavos, imagens()], ['Malbec', 19990, 1]);
  p.salvar({ id: um.id, nome: 'Malbec', preco: '210', imagem: '' });
  assert.equal(p.consultar().itens[0].imagem, um.imagem);
  p.salvar({ id: um.id, nome: 'Malbec', preco: '210', imagem: emTexto(new Uint8Array([...PNG, 9])) });
  assert.notEqual(p.consultar().itens[0].imagem, um.imagem);
  assert.equal(imagens(), 1);
  assert.throws(() => p.salvar({ id: um.id, nome: 'Outro', preco: '1', imagem: 'data:image/png;base64,AAAA' }), /PNG/);
  assert.deepEqual([p.consultar().itens[0].nome, imagens()], ['Malbec', 1]);
  p.salvar({ id: um.id, nome: 'Malbec', preco: '210', imagem: 'remover' });
  assert.deepEqual([p.consultar().itens[0].imagem, imagens()], [null, 0]);
  p.salvar({ nome: 'Asad', preco: '0', imagem: emTexto(PNG) });
  assert.equal(p.consultar().total, 21000);
  p.excluir(p.consultar().itens[0].id);
  assert.equal(imagens(), 0);
});

test('a busca só baixa de endereços conhecidos e segue sem a fonte que falhar', async () => {
  const pedidos: string[] = [];
  const loja = (url: string) => [{ productName: 'Malbec', items: [{ images: [{ imageUrl: url }] }] }];
  const responder = (lista: unknown) => (async (url: string) => {
    pedidos.push(String(url));
    if (String(url).includes('openbeautyfacts')) throw new Error('fora do ar');
    return String(url).includes('/search') ? Response.json(lista) : new Response(PNG);
  }) as unknown as typeof fetch;
  const boa = await criarBuscaDeImagens(responder(loja('https://x.vteximg.com.br/arquivos/ids/12/a.jpg'))).perfumes('malbec');
  assert.deepEqual(boa, [{ nome: 'Malbec', imagem: emTexto(PNG) }]);
  assert.ok(pedidos.includes('https://x.vteximg.com.br/arquivos/ids/12-500-500/a.jpg'));
  pedidos.length = 0;
  for (const ruim of ['http://127.0.0.1/a.png', 'https://vteximg.com.br.mal.com/a.png']) assert.deepEqual(await criarBuscaDeImagens(responder(loja(ruim))).perfumes('malbec'), []);
  assert.equal(pedidos.filter((u) => !u.includes('/search')).length, 0);
  await assert.rejects(criarBuscaDeImagens((async () => { throw new Error('sem rede'); }) as unknown as typeof fetch).aplicativos('netflix'), /não respondeu/);
});
