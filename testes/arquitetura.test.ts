import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

// Cada camada só pode importar as que estão na sua lista.
const PERMITIDO: Record<string, string[]> = {
  dominio: ['dominio'],
  aplicacao: ['dominio', 'aplicacao'],
  infraestrutura: ['dominio', 'aplicacao', 'infraestrutura'],
  interface: ['dominio', 'aplicacao', 'interface', 'composicao'],
  composicao: ['dominio', 'aplicacao', 'infraestrutura'],
  index: ['dominio', 'aplicacao', 'interface', 'composicao'],
};
const raiz = path.resolve('src');

function local(arquivo: string) {
  const p = path.relative(raiz, arquivo).split(path.sep);
  if (p[0] === 'modulos') return { area: p[1], camada: p[2].replace(/\.tsx?$/, '') };
  return { area: p[0], camada: p[0] === 'compartilhado' ? p[1] : 'app' };
}

export function violacoes(arquivo: string, codigo: string): string[] {
  const de = local(arquivo);
  const erros: string[] = [];
  for (const [, alvo] of codigo.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const erro = (motivo: string) => erros.push(`${path.relative(raiz, arquivo)} -> ${alvo}: ${motivo}`);
    if (alvo.startsWith('@/') && !alvo.startsWith('@/components/')) erro('o atalho @/ só serve para src/components');
    if (!alvo.startsWith('.')) {
      if (['dominio', 'aplicacao'].includes(de.camada)) erro('regras não dependem de bibliotecas');
      continue;
    }
    if (alvo.endsWith('.css')) continue;
    const para = local(path.resolve(path.dirname(arquivo), alvo));
    if (de.area === 'app') {
      if (!['app', 'compartilhado'].includes(para.area) && para.camada !== 'index') erro('use o index do módulo');
    } else if (para.area === 'app') erro('módulos não dependem das telas');
    else if (de.area === para.area) {
      if (de.area !== 'compartilhado' && !PERMITIDO[de.camada]?.includes(para.camada)) erro(`${de.camada} não acessa ${para.camada}`);
      if (de.area === 'compartilhado' && de.camada === 'dominio' && para.camada !== 'dominio') erro('domínio só acessa domínio');
    } else if (para.area === 'compartilhado') {
      if (['dominio', 'aplicacao'].includes(de.camada) && para.camada !== 'dominio') erro('regras só usam o domínio compartilhado');
    } else if (de.area === 'compartilhado') erro('compartilhado não conhece módulos');
    else if (para.camada !== 'index') erro('use o index do outro módulo');
  }
  return erros;
}

test('as dependências apontam para dentro', () => {
  const arquivos = fs.readdirSync(raiz, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
  assert.ok(arquivos.length > 20);
  assert.deepEqual(arquivos.flatMap((f) => violacoes(path.join(raiz, f), fs.readFileSync(path.join(raiz, f), 'utf8'))), []);
});

test('a verificação acusa violações', () => {
  const f = (p: string) => path.join(raiz, p);
  assert.equal(violacoes(f('modulos/financeiro/dominio/x.ts'), "import a from '../infraestrutura/y.ts'").length, 1);
  assert.equal(violacoes(f('modulos/financeiro/aplicacao/x.ts'), "import fs from 'node:fs'").length, 1);
  assert.equal(violacoes(f('modulos/inicio/interface/x.tsx'), "import a from '../../cerebro/composicao.ts'").length, 1);
  assert.equal(violacoes(f('modulos/inicio/interface/x.tsx'), "import a from '@/modulos/cerebro/composicao.ts'").length, 1);
  assert.equal(violacoes(f('app/page.tsx'), "import a from '../modulos/cerebro/dominio/x.ts'").length, 1);
});
