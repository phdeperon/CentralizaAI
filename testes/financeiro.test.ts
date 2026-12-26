import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { lerReais } from '../src/compartilhado/dominio/dinheiro.ts';
import { comBarras, deBrasileiro, dataValida, limitesDoMes, somarDias, somarMesesNaData } from '../src/compartilhado/dominio/datas.ts';
import { abrirBanco, copiarBanco } from '../src/compartilhado/infraestrutura/banco.ts';
import { criarAlbum } from '../src/compartilhado/infraestrutura/imagens.ts';
import { criarFinanceiro } from '../src/modulos/financeiro/aplicacao/casosDeUso.ts';
import { proximaRenovacao } from '../src/modulos/financeiro/dominio/assinatura.ts';
import { agruparPorCompra } from '../src/modulos/financeiro/dominio/agrupar.ts';
import { buscarPorDescricao } from '../src/modulos/financeiro/dominio/busca.ts';
import { ordenarPorValor, proximaOrdem } from '../src/modulos/financeiro/dominio/ordem.ts';
import { contarDias, diasDaFolha, escolherDia, ultimosDias } from '../src/modulos/financeiro/dominio/periodo.ts';
import { dividirEmParcelas } from '../src/modulos/financeiro/dominio/parcelas.ts';
import { repositorioSqlite } from '../src/modulos/financeiro/infraestrutura/repositorioSqlite.ts';

function montar(hoje = '2026-12-25') {
  const banco = abrirBanco(':memory:');
  let n = 0;
  return criarFinanceiro({ repositorio: repositorioSqlite(() => banco), album: criarAlbum(() => banco), hoje: () => hoje, novoId: () => String(++n) });
}
const mes = { de: '2026-12-01', ate: '2026-12-31' };

test('lê valores em reais e recusa formatos ambíguos', () => {
  assert.equal(lerReais('1.234,56'), 123456);
  assert.equal(lerReais('R$ 10'), 1000);
  assert.equal(lerReais('0,5'), 50);
  for (const ruim of ['', '1.5', '12.34,00', '-10', 'abc', '1,234']) assert.throws(() => lerReais(ruim), /formato/);
});

test('datas inexistentes, virada de ano e ano bissexto', () => {
  assert.equal(dataValida('2026-02-30'), false);
  assert.equal(somarDias('2026-12-28', 7), '2027-01-04');
  assert.deepEqual(limitesDoMes('2028-02-10'), { de: '2028-02-01', ate: '2028-02-29' });
});

test('data digitada em formato brasileiro', () => {
  assert.deepEqual(['5/1/2026', '29/02/2028', '30/02/2026', '1/1/26', ''].map(deBrasileiro), ['2026-01-05', '2028-02-29', '', '', '']);
  assert.deepEqual(['2', '25', '2512', '25122026', '5/', '05/1/', '2026-12-25'].map(comBarras), ['2', '25/', '25/12/', '25/12/2026', '05/', '05/01/', '25/12/2026']);
});

test('soma sem erro de arredondamento e filtra', () => {
  const f = montar();
  f.salvarLancamento({ tipo: 'entrada', descricao: 'A', valor: '0,10', data: '2026-12-01', categoria: 'X' });
  f.salvarLancamento({ tipo: 'entrada', descricao: 'B', valor: '0,20', data: '2026-12-31', categoria: 'X' });
  f.salvarLancamento({ tipo: 'saida', descricao: 'C', valor: '0,05', data: '2026-12-10', categoria: 'Y' });
  f.salvarLancamento({ tipo: 'saida', descricao: 'Fora', valor: '9,00', data: '2027-01-01', categoria: 'Y' });
  const tudo = f.consultarLancamentos(mes);
  assert.deepEqual([tudo.entradas, tudo.saidas, tudo.saldo], [30, 5, 25]);
  assert.equal(f.consultarLancamentos({ ...mes, categoria: 'Y' }).itens.length, 1);
  assert.equal(f.consultarLancamentos({ ...mes, tipo: 'entrada' }).itens.length, 2);
});

test('edita, exclui e valida lançamentos', () => {
  const f = montar();
  const base = { tipo: 'saida', descricao: 'A', valor: '5', data: '2026-12-01', categoria: 'X' };
  f.salvarLancamento(base);
  f.salvarLancamento({ ...base, id: '1', valor: '7' });
  assert.deepEqual(f.consultarLancamentos(mes).itens.map((l) => l.centavos), [700]);
  assert.throws(() => f.salvarLancamento({ ...base, valor: '0' }), /maior que zero/);
  assert.throws(() => f.salvarLancamento({ ...base, descricao: ' ' }), /descrição/);
  assert.throws(() => f.salvarLancamento({ ...base, id: 'nada' }), /não existe/);
  f.excluirLancamento('1');
  assert.equal(f.consultarLancamentos(mes).itens.length, 0);
});

test('conta muda de situação com a data, o pagamento e a edição', () => {
  const f = montar();
  const conta = (descricao: string, vencimento: string) => f.salvarConta({ descricao, vencimento, valor: '10', categoria: 'Casa' });
  conta('Ontem', '2026-12-24'); conta('Hoje', '2026-12-25'); conta('Em 7 dias', '2027-01-01'); conta('Em 8 dias', '2027-01-02');
  const { abertas, totalEmAberto } = f.listarContas();
  assert.deepEqual(abertas.map((c) => c.situacao), ['atrasada', 'pendente', 'pendente', 'pendente']);
  assert.deepEqual(abertas.map((c) => c.venceLogo), [false, true, true, false]);
  assert.equal(totalEmAberto, 4000);
  f.marcarConta('1', true);
  f.salvarConta({ id: '1', descricao: 'Ontem', vencimento: '2026-12-24', valor: '20', categoria: 'Casa' });
  assert.equal(f.listarContas().pagas[0].centavos, 2000);
  f.marcarConta('1', false);
  assert.equal(f.listarContas().pagas.length, 0);
});

test('parcelas somam o total e respeitam o fim do mês', () => {
  const p = dividirEmParcelas(100000, 3, '2027-01-31');
  assert.deepEqual(p.map((x) => x.centavos), [33334, 33333, 33333]);
  assert.deepEqual(p.map((x) => x.vencimento), ['2027-01-31', '2027-02-28', '2027-03-31']);
  assert.equal(somarMesesNaData('2026-12-15', 1), '2027-01-15');
  assert.equal(somarMesesNaData('2027-11-30', 3), '2028-02-29');
  for (let n = 1; n <= 12; n++) assert.equal(dividirEmParcelas(123457, n, '2026-12-01').reduce((s, x) => s + x.centavos, 0), 123457);
  for (const n of [0, 13, 1.5, NaN]) assert.throws(() => dividirEmParcelas(1000, n, '2026-12-01'), /1 a 12/);
  assert.throws(() => dividirEmParcelas(2, 3, '2026-12-01'), /baixo demais/);
});

test('conta parcelada: paga, edita e exclui parcelas', () => {
  const f = montar();
  const base = { descricao: 'Sofá', valor: '1.000,00', vencimento: '2026-12-28', categoria: 'Casa' };
  f.salvarConta({ ...base, parcelas: '3' });
  f.salvarConta({ ...base, descricao: 'Luz', valor: '50', parcelas: '1' });
  const sofa = () => f.listarContas().abertas.filter((c) => c.descricao.startsWith('Sofá'));
  assert.deepEqual(sofa().map((c) => [c.parcela, c.parcelas, c.centavos]), [[1, 3, 33334], [2, 3, 33333], [3, 3, 33333]]);
  assert.equal(f.listarContas().totalEmAberto, 105000);
  assert.equal(f.listarContas().abertas.find((c) => c.descricao === 'Luz')!.compra, null);
  f.marcarConta(sofa()[0].id, true);
  f.salvarConta({ ...base, id: sofa()[0].id, descricao: 'Sofá novo', valor: '400' });
  assert.deepEqual(sofa().map((c) => [c.parcela, c.centavos]), [[2, 40000], [3, 33333]]);
  f.excluirConta(sofa()[1].id, true);
  assert.equal(sofa().length, 0);
  assert.equal(f.listarContas().pagas.length, 1);
  assert.equal(f.listarContas().abertas.length, 1);
  assert.throws(() => f.salvarConta({ ...base, parcelas: 'x' }), /parcelas/);
});

test('investimentos: total, diferença e distribuição pelo valor atual', () => {
  const f = montar();
  assert.deepEqual(f.consultarInvestimentos().distribuicao, []);
  f.salvarInvestimento({ nome: 'A', tipo: 'Renda fixa', investido: '100', atual: '150', data: '2026-01-01' });
  f.salvarInvestimento({ nome: 'B', tipo: 'Ações', investido: '100', atual: '50', data: '2026-01-01' });
  const r = f.consultarInvestimentos();
  assert.deepEqual([r.investido, r.atual, r.diferenca], [20000, 20000, 0]);
  assert.deepEqual(r.distribuicao.map((d) => [d.tipo, d.percentual]), [['Renda fixa', 75], ['Ações', 25]]);
});

test('dados persistem e as cópias diárias ficam em sete', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'centraliza-'));
  const arquivo = path.join(pasta, 'a.db');
  const b = abrirBanco(arquivo);
  b.exec("INSERT INTO preferencias VALUES ('x', 'y')");
  for (let d = 1; d <= 9; d++) copiarBanco(b, path.join(pasta, 'copias'), `2026-12-0${d}`);
  b.close();
  const copias = fs.readdirSync(path.join(pasta, 'copias'));
  assert.deepEqual([copias.length, copias[0]], [7, 'centraliza-2026-12-03.db']);
  for (const f of [arquivo, path.join(pasta, 'copias', copias[0])]) {
    const c = abrirBanco(f);
    assert.equal((c.prepare('SELECT valor FROM preferencias').get() as { valor: string }).valor, 'y');
    c.close();
  }
  fs.rmSync(pasta, { recursive: true });
});

test('busca por descrição ignora acentos, maiúsculas e ordem das palavras', () => {
  const itens = ['Padaria São João', 'ZUL Regularizacao 2LCN SP BRA', 'ZUL 10 cartoes'].map((descricao) => ({ descricao }));
  const nomes = (b: string) => buscarPorDescricao(itens, b).map((i) => i.descricao);
  assert.deepEqual(nomes('sao'), ['Padaria São João']);
  assert.deepEqual(nomes('REGULARIZAÇÃO zul'), ['ZUL Regularizacao 2LCN SP BRA']);
  assert.equal(nomes('zul').length, 2);
  assert.equal(nomes('  ').length, 3);
  assert.deepEqual(nomes('(['), []);
});

test('ordena por valor nos dois sentidos e volta à ordem original', () => {
  const itens = [500, 90000, 20, 500].map((centavos, id) => ({ id, centavos }));
  const ids = (o: 'maior' | 'menor' | null) => ordenarPorValor(itens, o).map((i) => i.id);
  assert.deepEqual(ids('maior'), [1, 0, 3, 2]);
  assert.deepEqual(ids('menor'), [2, 0, 3, 1]);
  assert.deepEqual(ids(null), [0, 1, 2, 3]);
  assert.deepEqual([null, 'maior', 'menor'].map((o) => proximaOrdem(o as never)), ['maior', 'menor', null]);
});

test('agrupa as parcelas da mesma compra e mantém a ordem', () => {
  const contas = [['a1', 'a'], ['luz', null], ['a2', 'a'], ['b1', 'b'], ['a3', 'a']].map(([id, compra]) => ({ id: id!, compra: compra ?? null }));
  assert.deepEqual(agruparPorCompra(contas).map((g) => [g.principal.id, g.outras.map((c) => c.id)]), [['a1', ['a2', 'a3']], ['luz', []], ['b1', []]]);
});

test('períodos: últimos dias, escolha em dois cliques e folha do mês', () => {
  assert.deepEqual(ultimosDias('2027-01-03', 7), { de: '2026-12-28', ate: '2027-01-03' });
  for (const n of [7, 15, 30]) assert.equal(contarDias(ultimosDias('2026-12-25', n)), n);
  const comeco = escolherDia({ de: '2026-12-01', ate: '2026-12-31' }, '2026-12-10');
  assert.deepEqual(comeco, { de: '2026-12-10', ate: null });
  assert.deepEqual(escolherDia(comeco, '2026-12-20'), { de: '2026-12-10', ate: '2026-12-20' });
  assert.deepEqual(escolherDia(comeco, '2026-12-05'), { de: '2026-12-05', ate: '2026-12-10' });
  const folha = diasDaFolha('2026-12-25');
  assert.deepEqual([folha.length, folha[0], folha[41]], [42, '2026-11-29', '2027-01-09']);
});

test('saldo da conta parte do valor informado e soma só os dias seguintes, até hoje', () => {
  const f = montar();
  const l = (tipo: string, valor: string, data: string) => f.salvarLancamento({ tipo, descricao: 'X', valor, data, categoria: 'Y' });
  assert.equal(f.saldoDaConta(), undefined);
  l('saida', '50', '2026-12-20'); l('entrada', '100', '2026-12-22'); l('saida', '30,50', '2026-12-25'); l('entrada', '900', '2026-12-26');
  f.informarSaldo({ valor: '424,10', data: '2026-12-20' });
  assert.equal(f.saldoDaConta()!.centavos, 49360);
  f.informarSaldo({ valor: '-10', data: '2026-12-25' });
  assert.equal(f.saldoDaConta()!.centavos, -1000);
  assert.throws(() => f.informarSaldo({ valor: '1', data: '2026-12-26' }), /hoje/);
  assert.throws(() => f.informarSaldo({ valor: '--1', data: '2026-12-25' }), /formato/);
});

test('contas do período: a pagar, pago e atrasadas de antes', () => {
  const f = montar();
  const conta = (descricao: string, valor: string, vencimento: string, parcelas = '1') => f.salvarConta({ descricao, valor, vencimento, categoria: 'Casa', parcelas });
  conta('Luz', '100', '2026-12-10');
  conta('Notebook', '3000', '2026-12-31', '3');
  conta('Água', '50', '2027-01-31');
  f.marcarConta(f.listarContas().abertas.find((c) => c.descricao === 'Água')!.id, true);
  const janeiro = f.contasDoPeriodo({ de: '2027-01-01', ate: '2027-01-31' });
  assert.deepEqual([janeiro.totalAPagar, janeiro.totalPago, janeiro.total], [100000, 5000, 105000]);
  assert.deepEqual(janeiro.abertas.map((c) => c.parcela), [2]);
  assert.deepEqual(janeiro.atrasadasAntes.map((c) => c.descricao), ['Luz']);
  assert.equal(f.contasDoPeriodo({ de: '2028-01-01', ate: '2028-01-31' }).total, 0);
});

test('assinatura: próxima renovação e custo', () => {
  const proxima = (renovacao: string, ciclo: 'mensal' | 'anual', hoje: string) => proximaRenovacao({ renovacao, ciclo }, hoje);
  assert.equal(proxima('2026-12-25', 'mensal', '2026-12-25'), '2026-12-25');
  assert.equal(proxima('2026-01-31', 'mensal', '2026-02-10'), '2026-02-28');
  assert.equal(proxima('2026-01-31', 'mensal', '2026-03-01'), '2026-03-31');
  assert.equal(proxima('2026-11-20', 'mensal', '2026-12-25'), '2027-01-20');
  assert.equal(proxima('2024-02-29', 'anual', '2026-12-25'), '2027-02-28');
  assert.equal(proxima('2027-06-01', 'anual', '2026-12-25'), '2027-06-01');

  const f = montar('2027-02-10');
  const base = { nome: 'Netflix', preco: '20,90', renovacao: '2027-01-31', ciclo: 'mensal', imagem: '' };
  f.salvarAssinatura(base);
  f.salvarAssinatura({ ...base, nome: 'Domínio', preco: '60', ciclo: 'anual' });
  const { itens, porMes, porAno } = f.consultarAssinaturas();
  assert.deepEqual([porMes, porAno], [2590, 31080]);
  assert.deepEqual(itens.map((a) => [a.nome, a.proxima]), [['Netflix', '2027-02-28'], ['Domínio', '2028-01-31']]);
  // Salvar sem mexer na data mantém o dia 31.
  f.salvarAssinatura({ ...base, id: itens[0].id, preco: '25', renovacao: itens[0].proxima });
  assert.equal(f.consultarAssinaturas().itens[0].renovacao, '2027-01-31');
  assert.throws(() => f.salvarAssinatura({ ...base, ciclo: 'semanal' }), /mensal ou anual/);
  f.excluirAssinatura(itens[0].id);
  assert.equal(f.consultarAssinaturas().itens.length, 1);
});
