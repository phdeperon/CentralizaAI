import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { criarCerebro } from '../src/modulos/cerebro/aplicacao/casosDeUso.ts';
import { extrairLinks, extrairTags, validarNome } from '../src/modulos/cerebro/dominio/anotacao.ts';
import { repositorioMarkdown } from '../src/modulos/cerebro/infraestrutura/repositorioMarkdown.ts';

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cerebro-'));
after(() => fs.rmSync(base, { recursive: true }));
let n = 0;
function montar() {
  const raiz = path.join(base, String(++n));
  return { raiz, c: criarCerebro(repositorioMarkdown(() => raiz)) };
}

test('extrai links e tags', () => {
  assert.deepEqual(extrairLinks('[[A]] e [[B|apelido]] e [[A]] [[]]'), ['A', 'B']);
  assert.deepEqual(extrairTags('# Título\n#plantas e#nao #Casa #123 #ação'), ['plantas', 'casa', 'ação']);
});

test('recusa nomes que quebram arquivos ou links', () => {
  for (const ruim of ['', '../x', 'a/b', 'a]b', '.oculto', 'CON', 'fim.']) assert.throws(() => validarNome(ruim));
  assert.equal(validarNome(' Horta na varanda '), 'Horta na varanda');
});

test('cria arquivos .md, busca sem acento e filtra', () => {
  const { raiz, c } = montar();
  c.criarPasta('Casa');
  c.criar('Calendário', 'Casa', 'Plantar em março #horta');
  c.criar('Outra', '', 'nada');
  assert.equal(fs.readFileSync(path.join(raiz, 'Casa', 'Calendário.md'), 'utf8'), 'Plantar em março #horta');
  assert.deepEqual(c.listar({ texto: 'calendario' }).map((a) => a.titulo), ['Calendário']);
  assert.deepEqual(c.listar({ texto: 'MARCO' }).map((a) => a.titulo), ['Calendário']);
  assert.equal(c.listar({ pasta: 'Casa' }).length, 1);
  assert.equal(c.listar({ tag: 'horta' }).length, 1);
  assert.throws(() => c.criar('calendario', ''), /Já existe/);
});

test('lista quem aponta para a atual e atualiza links ao renomear', () => {
  const { c } = montar();
  c.criar('Horta', '');
  c.criar('Adubo', '', 'ver [[horta]] e [[Horta|a horta]] e [[Nova]]');
  assert.deepEqual(c.abrir('Horta.md')!.apontamPara.map((a) => a.titulo), ['Adubo']);
  assert.deepEqual(c.abrir('Adubo.md')!.destinos, { horta: 'Horta.md', Horta: 'Horta.md', Nova: null });
  assert.equal(c.renomear('Horta.md', 'Jardim', ''), 'Jardim.md');
  assert.equal(c.abrir('Adubo.md')!.texto, 'ver [[Jardim]] e [[Jardim|a horta]] e [[Nova]]');
});

test('não sobrescreve mudança feita fora do app', () => {
  const { raiz, c } = montar();
  const caminho = c.criar('A', '');
  const { versao } = c.abrir(caminho)!;
  const nova = c.salvar(caminho, 'um', versao);
  c.salvar(caminho, 'dois', nova);
  fs.writeFileSync(path.join(raiz, 'A.md'), 'de fora');
  fs.utimesSync(path.join(raiz, 'A.md'), 1, 1);
  assert.throws(() => c.salvar(caminho, 'três', nova), /alterado fora/);
  assert.equal(c.abrir(caminho)!.texto, 'de fora');
});

test('exclusão guarda na lixeira e pasta com conteúdo não é excluída', () => {
  const { raiz, c } = montar();
  c.criarPasta('P');
  const caminho = c.criar('A', 'P', 'texto');
  assert.throws(() => c.excluirPasta('P'), /conteúdo/);
  c.excluir(caminho);
  assert.equal(c.listar().length, 0);
  assert.equal(fs.readdirSync(path.join(raiz, '.lixeira')).length, 1);
  c.excluirPasta('P');
  assert.deepEqual(c.pastas(), []);
});

test('caminhos do navegador não saem da pasta', () => {
  const { c } = montar();
  for (const ruim of ['../a.md', 'x/../../a.md', '.lixeira/a.md', 'C:/a.md', '..\\a.md', 'a.txt', '/a.md']) {
    assert.throws(() => c.abrir(ruim), /inválido/, ruim);
  }
});

test('pastas dentro de pastas', () => {
  const { c } = montar();
  c.criarPasta('Casa');
  c.criarPasta('Jardim', 'Casa');
  c.criarPasta('Jardim');
  assert.deepEqual(c.pastas(), ['Casa', 'Casa/Jardim', 'Jardim']);
  assert.throws(() => c.criarPasta('jardim', 'Casa'), /Já existe/);
  assert.throws(() => c.criarPasta('X', 'Não há'), /não existe/);
  assert.equal(c.criar('Rosas', 'Casa/Jardim'), 'Casa/Jardim/Rosas.md');
});

test('grafo liga anotações sem repetir e sempre com o mesmo desenho', () => {
  const { c } = montar();
  c.criar('A', '', '[[B]] [[b]] [[A]] [[Futura]]');
  c.criar('B', '', '[[a]]');
  c.criar('Sozinha', '');
  const g = c.grafo();
  assert.deepEqual(g.pontos.map((p) => [p.titulo, p.caminho, p.ligacoes]), [['A', 'A.md', 2], ['B', 'B.md', 1], ['Sozinha', 'Sozinha.md', 0], ['Futura', null, 1]]);
  assert.equal(g.linhas.length, 2);
  assert.deepEqual(c.grafo(), g);
  assert.ok(g.pontos.every((p, i) => g.pontos.every((o, j) => i === j || Math.hypot(p.x - o.x, p.y - o.y) > 30)));
});
