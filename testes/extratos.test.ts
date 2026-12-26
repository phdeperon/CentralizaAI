import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrirBanco } from '../src/compartilhado/infraestrutura/banco.ts';
import { criarAlbum } from '../src/compartilhado/infraestrutura/imagens.ts';
import { criarFinanceiro } from '../src/modulos/financeiro/aplicacao/casosDeUso.ts';
import { criarExtratos } from '../src/modulos/financeiro/aplicacao/extratos.ts';
import { criarRelatorios } from '../src/modulos/financeiro/aplicacao/relatorios.ts';
import { interpretarLeitura, valorImpresso } from '../src/modulos/financeiro/dominio/extrato.ts';
import { numerosEstranhos, somarMeses } from '../src/modulos/financeiro/dominio/relatorio.ts';
import { criarGemini } from '../src/modulos/financeiro/infraestrutura/gemini.ts';
import { repositorioSqlite } from '../src/modulos/financeiro/infraestrutura/repositorioSqlite.ts';

const pdf = new TextEncoder().encode('%PDF-1.7 teste');
const linha = (descricao: string, valor: string, extra = {}) => ({ data: '2026-12-12', descricao, valor, tipo: 'saida', categoria: 'Mercado', ...extra });
const leitura = (lancamentos: object[], extra = {}) => ({ legivel: true, motivo: '', saldo_inicial: '', saldo_final: '', lancamentos, ...extra });

function montar(resposta: unknown, texto = '') {
  const banco = abrirBanco(':memory:');
  let n = 0;
  const dep = { repositorio: repositorioSqlite(() => banco), album: criarAlbum(() => banco), hoje: () => '2026-12-25', novoId: () => String(++n) };
  const f = criarFinanceiro(dep);
  const vistos: unknown[] = [];
  return {
    f, vistos,
    e: criarExtratos({ ...dep, leitor: { ler: async () => resposta }, categorias: f.sugestoesDeCategoria, salvarLancamento: f.salvarLancamento }),
    r: criarRelatorios({ ...dep, escritor: { explicar: async (d) => { vistos.push(d); return texto; } } }),
  };
}
const tudo = { de: '2000-01-01', ate: '2100-01-01' };
const form = (p: { id: string; tipo: string; descricao: string; data: string; categoria: string }, valor: string) => ({ id: p.id, tipo: p.tipo, descricao: p.descricao, data: p.data, categoria: p.categoria, valor });

test('lê valores impressos e não adivinha os ilegíveis', () => {
  assert.deepEqual(valorImpresso('R$ -1.234,56'), { centavos: 123456, negativo: true });
  assert.deepEqual(valorImpresso('10,00 D'), { centavos: 1000, negativo: true });
  assert.deepEqual(valorImpresso('10,00 C'), { centavos: 1000, negativo: false });
  for (const v of ['', 'abc', '1,00 2,00', 5, null]) assert.equal(valorImpresso(v), null);
  const l = interpretarLeitura(leitura([linha('X', '??', { data: '2026-13-40' })]));
  assert.ok(l.legivel && l.propostas[0].data === '' && l.propostas[0].centavos === null);
});

test('confere a soma com os saldos do extrato', () => {
  const caso = (final: string) => interpretarLeitura(leitura([linha('A', '10,00'), linha('B', '5,00', { tipo: 'entrada' })], { saldo_inicial: '100,00', saldo_final: final }));
  const certo = caso('95,00'); const errado = caso('90,00');
  assert.ok(certo.legivel && certo.avisos.length === 0);
  assert.ok(errado.legivel && errado.avisos[0].includes('não bate'));
});

test('PDF ilegível, vazio ou de outro tipo não cria nada', async () => {
  for (const r of [{ legivel: false, motivo: 'É uma receita.' }, leitura([]), 'lixo', null]) {
    const { e } = montar(r);
    await assert.rejects(e.importar('a.pdf', pdf), /Nenhum lançamento foi criado/);
    assert.equal(e.pendentes().length, 0);
  }
  await assert.rejects(montar({}).e.importar('a.pdf', new TextEncoder().encode('PK')), /não é um PDF/);
});

test('nada entra no saldo antes da confirmação e duplicados são sinalizados', async () => {
  const { f, e } = montar(leitura([linha('SUPERM CENTRAL', '684,30'), linha('Café', '5,00'), linha('café', '5,00'), linha('Livro', '50,00')]));
  f.salvarLancamento({ tipo: 'saida', descricao: 'Supermercado', valor: '684,30', data: '2026-12-12', categoria: 'Mercado' });
  await e.importar('dez.pdf', pdf);
  assert.equal(f.consultarLancamentos(tudo).itens.length, 1);
  const { propostas } = e.pendentes()[0];
  assert.match(propostas[0].duplicado!, /Supermercado/);
  assert.match(propostas[1].duplicado!, /mais de uma vez/);
  assert.equal(propostas[3].duplicado, undefined);
  e.confirmar([form(propostas[3], '55,00')]);
  assert.equal(f.consultarLancamentos(tudo).saidas, 68430 + 5500);
  assert.throws(() => e.confirmar([form(propostas[3], '55,00')]), /já foi revisado/);
  for (const p of propostas.slice(0, 3)) e.descartarProposta(p.id);
  assert.equal(e.pendentes().length, 0);
});

test('confirmação em grupo grava tudo ou nada', async () => {
  const { f, e } = montar(leitura([linha('A', '1,00'), linha('B', '')]));
  await e.importar('x.pdf', pdf);
  const [a, b] = e.pendentes()[0].propostas;
  assert.throws(() => e.confirmar([form(a, '1,00'), form(b, '')]), /^ErroDeValidacao|B:/);
  assert.equal(f.consultarLancamentos(tudo).itens.length, 0);
  assert.equal(e.pendentes()[0].propostas.length, 2);
  assert.match(e.pendentes()[0].avisos[0], /não puderam ser lidos/);
  e.confirmar([form(b, '2,00')]);
  assert.doesNotMatch(e.pendentes()[0].avisos.join(), /não puderam ser lidos/);
});

test('relatório calcula, compara meses e não envia descrições', async () => {
  const m = montar(null, 'As saídas foram de R$ 300,00 e Casa ficou com 67%.');
  const l = (descricao: string, valor: string, data: string, categoria: string) => m.f.salvarLancamento({ tipo: 'saida', descricao, valor, data, categoria });
  l('Segredo', '200', '2026-12-01', 'Casa'); l('Outro', '100', '2026-12-02', 'Mercado'); l('Antigo', '120', '2026-11-02', 'Mercado');
  const r = m.r.montar('2026-12');
  assert.deepEqual([r.saidas, r.diferencaDeSaidas, r.emAndamento], [30000, 18000, true]);
  assert.deepEqual(r.categorias.map((c) => [c.categoria, c.percentual]), [['Casa', 67], ['Mercado', 33]]);
  assert.deepEqual(r.aumentos, [{ categoria: 'Casa', diferenca: 20000 }]);
  assert.match(await m.r.explicar('2026-12'), /300,00/);
  assert.doesNotMatch(JSON.stringify(m.vistos), /Segredo|Outro|Antigo/);
  await assert.rejects(m.r.explicar('2026-01'), /Não há lançamentos/);
});

test('explicação com número que não existe é descartada', async () => {
  const m = montar(null, 'Você gastou R$ 999,00.');
  m.f.salvarLancamento({ tipo: 'saida', descricao: 'A', valor: '10', data: '2026-12-01', categoria: 'X' });
  await assert.rejects(m.r.explicar('2026-12'), /999/);
  assert.deepEqual(numerosEstranhos('R$ 1.000 e 40 %, R$ 7,00.', { a: 'R$\u00a01.000,00', b: '40%' }), ['R$7']);
  assert.equal(somarMeses('2026-01', -1), '2025-12');
});

test('Gemini: formato do pedido, sem armazenamento, e erros claros', async () => {
  const pedidos: { url: string; init: RequestInit }[] = [];
  const responder = (...r: [number, unknown][]) => criarGemini({
    chave: () => 'chave-falsa', esperar: async () => {},
    buscar: (async (url: string, init: RequestInit) => { pedidos.push({ url, init }); const [status, corpo] = r.length > 1 ? r.shift()! : r[0]; return new Response(JSON.stringify(corpo), { status }); }) as typeof fetch,
  });
  const ok = { status: 'completed', steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: '{"legivel":true}' }] }] };
  assert.deepEqual(await responder([503, {}], [200, ok]).ler(pdf, ['Casa']), { legivel: true });
  assert.equal(pedidos.length, 2);
  const corpo = JSON.parse(String(pedidos[0].init.body));
  assert.equal(corpo.store, false);
  assert.equal(Buffer.from(corpo.input[0].data, 'base64').toString(), '%PDF-1.7 teste');
  assert.doesNotMatch(pedidos[0].url + pedidos[0].init.body, /chave-falsa/);
  const erros: [number, RegExp][] = [[400, /recusou/], [401, /não foi aceita/], [403, /faturamento/], [429, /limite/], [503, /indisponível/]];
  for (const [status, regex] of erros) await assert.rejects(responder([status, {}]).ler(pdf, []), regex);
  await assert.rejects(responder([400, {}]).ler(new TextEncoder().encode('%PDF /Encrypt'), []), /senha/);
  await assert.rejects(responder([200, { ...ok, status: 'incomplete' }]).ler(pdf, []), /interrompida/);
  await assert.rejects(criarGemini({ chave: () => undefined }).ler(pdf, []), /não foi configurada/);
});

test('guarda os saldos do extrato e aponta a diferença depois da revisão', async () => {
  const { f, e } = montar(leitura([linha('A', '10,00'), linha('B', '5,00', { tipo: 'entrada' })], { saldo_inicial: '100,00', saldo_final: '95,00' }));
  await e.importar('dez.pdf', pdf);
  assert.equal(e.conferidos().length, 0);
  const [a, b] = e.pendentes()[0].propostas;
  e.confirmar([form(a, '10,00')]);
  e.descartarProposta(b.id);
  assert.deepEqual(e.conferidos().map((c) => [c.inicial, c.final, c.diferenca]), [[10000, 9500, 500]]);
  f.salvarLancamento({ tipo: 'entrada', descricao: 'B', valor: '5', data: '2026-12-12', categoria: 'X' });
  assert.equal(e.conferidos()[0].diferenca, 0);
  await e.importar('outro.pdf', pdf);
  e.descartar(e.pendentes()[0].id);
  assert.equal(e.conferidos().length, 1);
});
