// Gera o instalador de Windows em instalador/. A montagem é feita na pasta temporária, longe do OneDrive.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, Platform } from 'electron-builder';

const VERSAO_DO_ELECTRON = '45.8.2';
const CONSTRUCAO = '.next-instalador';
const projeto = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const montagem = fs.mkdtempSync(path.join(os.tmpdir(), 'centraliza-'));
const guardados = ['tsconfig.json', 'next-env.d.ts'].filter((f) => fs.existsSync(f)).map((f) => [f, fs.readFileSync(f)]);

try {
  try {
    const next = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], {
      stdio: 'inherit', env: { ...process.env, CENTRALIZA_INSTALADOR: CONSTRUCAO },
    });
    if (next.status !== 0) throw new Error('A construção do app falhou.');
  } finally {
    // O Next altera estes arquivos quando a pasta de construção muda.
    for (const [arquivo, conteudo] of guardados) fs.writeFileSync(arquivo, conteudo);
  }

  // Só entra o que está nesta lista. Anotações, chaves e bancos do projeto nunca vão para o instalador.
  const pronto = path.join(CONSTRUCAO, 'standalone');
  const servidor = path.join(montagem, 'servidor');
  for (const item of ['server.js', 'package.json', 'node_modules', CONSTRUCAO]) {
    fs.cpSync(path.join(pronto, item), path.join(servidor, item), { recursive: true, dereference: true });
  }
  fs.cpSync(path.join(CONSTRUCAO, 'static'), path.join(servidor, CONSTRUCAO, 'static'), { recursive: true });

  // O Next grava o caminho desta máquina, com o nome do usuário, na configuração. O servidor pronto não precisa dele.
  const daqui = JSON.stringify(process.cwd()).slice(1, -1);
  for (const arquivo of ['server.js', path.join(CONSTRUCAO, 'required-server-files.json')]) {
    const alvo = path.join(servidor, arquivo);
    fs.writeFileSync(alvo, fs.readFileSync(alvo, 'utf8').replaceAll(daqui, 'C:\\\\CentralizaAI'));
  }
  const vazou = fs.readdirSync(servidor, { recursive: true, encoding: 'utf8' })
    .filter((f) => !f.startsWith('node_modules') && fs.statSync(path.join(servidor, f)).isFile())
    .filter((f) => { const texto = fs.readFileSync(path.join(servidor, f), 'latin1'); return texto.includes(os.homedir()) || texto.includes(JSON.stringify(os.homedir()).slice(1, -1)); });
  if (vazou.length) throw new Error(`Há um caminho pessoal em: ${vazou.join(', ')}`);

  const programa = path.join(montagem, 'programa');
  fs.mkdirSync(programa);
  fs.copyFileSync('desktop/principal.cjs', path.join(programa, 'principal.cjs'));
  fs.writeFileSync(path.join(programa, 'package.json'), JSON.stringify({
    name: projeto.name, productName: 'CentralizaAI', version: projeto.version, main: 'principal.cjs',
    description: 'CentralizaAI', author: 'CentralizaAI',
  }));

  await build({
    targets: Platform.WINDOWS.createTarget('nsis'),
    projectDir: programa,
    publish: 'never',
    config: {
      appId: 'br.com.centralizaai.app',
      productName: 'CentralizaAI',
      electronVersion: VERSAO_DO_ELECTRON,
      electronLanguages: ['pt-BR', 'en-US'],
      npmRebuild: false,
      directories: { output: path.join(montagem, 'saida') },
      files: ['principal.cjs', 'package.json'],
      extraResources: [
        { from: servidor, to: 'servidor', filter: ['**/*', '!node_modules'] },
        { from: path.join(servidor, 'node_modules'), to: 'servidor/node_modules', filter: ['**/*'] },
      ],
      electronFuses: { runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, onlyLoadAppFromAsar: true },
      win: { icon: path.resolve('desktop/icone.png') },
      nsis: {
        artifactName: 'CentralizaAI-Instalador-${version}.exe',
        oneClick: false, perMachine: false, selectPerMachineByDefault: false, allowToChangeInstallationDirectory: true,
        createDesktopShortcut: true, createStartMenuShortcut: true, shortcutName: 'CentralizaAI', deleteAppDataOnUninstall: false,
        installerLanguages: ['pt_BR'], language: '1046', differentialPackage: false,
      },
    },
  });

  const nome = `CentralizaAI-Instalador-${projeto.version}.exe`;
  fs.mkdirSync('instalador', { recursive: true });
  fs.copyFileSync(path.join(montagem, 'saida', nome), path.join('instalador', nome));
  console.log(`\nPronto: instalador/${nome}`);
} finally {
  if (process.env.MANTER_MONTAGEM) console.log(`Montagem em ${montagem}`);
  else fs.rmSync(montagem, { recursive: true, force: true });
  fs.rmSync(CONSTRUCAO, { recursive: true, force: true });
}
