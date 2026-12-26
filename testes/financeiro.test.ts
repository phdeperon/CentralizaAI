import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { lerReais } from '../src/compartilhado/dominio/dinheiro.ts';
import { dataValida, limitesDoMes, somarDias } from '../src/compartilhado/dominio/datas.ts';
import { abrirBanco, copiarBanco } from '../src/compartilhado/infraestrutura/banco.ts';
import { criarFinanceiro } from '../src/modulos/financeiro/aplicacao/casosDeUso.ts';
import { repositorioSqlite } from '../src/modulos/financeiro/infraestrutura/repositorioSqlite.ts';

function montar(hoje = '2026-12-25') {
  const banco = abrirBanco(':memory:');
  let n = 0;
  return criarFinanceiro({ repositorio: repositorioSqlite(() => banco), hoje: () => hoje, novoId: () => String(++n) });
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
