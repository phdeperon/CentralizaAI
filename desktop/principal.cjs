// Programa de Windows: sobe o servidor do app só neste computador e mostra as telas em uma janela própria.
const { app, BrowserWindow, dialog, Menu, session, shell, utilityProcess } = require('electron');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

// Fora da pasta do programa, para continuar no lugar quando ele é atualizado ou desinstalado.
const dados = process.env.CENTRALIZA_DADOS ?? path.join(os.homedir(), 'CentralizaAI-dados');
const anotacoes = process.env.CENTRALIZA_ANOTACOES ?? path.join(dados, 'Minhas Anotações');
const chave = process.env.CENTRALIZA_CHAVE ?? path.join(dados, 'chave-gemini.txt');
const registro = path.join(app.getPath('userData'), 'servidor.log');

let janela;
let servidor;
let encerrando = false;

const portaLivre = () => new Promise((resolver, rejeitar) => {
  const teste = net.createServer().once('error', rejeitar);
  teste.listen(0, '127.0.0.1', () => {
    const { port } = teste.address();
    teste.close(() => resolver(port));
  });
});

function falhar(mensagem) {
  if (encerrando) return;
  encerrando = true;
  dialog.showErrorBox('CentralizaAI', `${mensagem}\n\nSeus dados continuam guardados em:\n${dados}\n\nDetalhes do erro:\n${registro}`);
  app.quit();
}

async function subirServidor() {
  const pasta = path.join(process.resourcesPath, 'servidor');
  const porta = await portaLivre();
  const saida = fs.createWriteStream(registro);
  servidor = utilityProcess.fork(path.join(pasta, 'server.js'), [], {
    cwd: pasta,
    stdio: 'pipe',
    serviceName: 'Servidor do CentralizaAI',
    env: {
      ...process.env, NODE_ENV: 'production', HOSTNAME: '127.0.0.1', PORT: String(porta),
      CENTRALIZA_DADOS: dados, CENTRALIZA_ANOTACOES: anotacoes, CENTRALIZA_CHAVE: chave,
    },
  });
  servidor.stdout.pipe(saida, { end: false });
  servidor.stderr.pipe(saida, { end: false });
  servidor.once('exit', () => falhar('O aplicativo parou de funcionar. Feche e abra de novo.'));

  const endereco = `http://127.0.0.1:${porta}`;
  for (const limite = Date.now() + 30_000; Date.now() < limite && !encerrando;) {
    try {
      await fetch(`${endereco}/entrar`);
      return endereco;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error('O servidor local não respondeu.');
}

const abrirFora = (url) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); };

async function abrirPasta(pasta) {
  fs.mkdirSync(pasta, { recursive: true });
  const erro = await shell.openPath(pasta);
  if (erro) dialog.showErrorBox('CentralizaAI', `Não foi possível abrir a pasta:\n${pasta}`);
}

function montarMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Arquivo', submenu: [
      { label: 'Abrir a pasta das anotações', click: () => abrirPasta(anotacoes) },
      { label: 'Abrir a pasta dos dados', click: () => abrirPasta(dados) },
      { type: 'separator' },
      { label: 'Sair', role: 'quit' },
    ] },
    { label: 'Editar', submenu: [
      { label: 'Desfazer', role: 'undo' }, { label: 'Refazer', role: 'redo' }, { type: 'separator' },
      { label: 'Recortar', role: 'cut' }, { label: 'Copiar', role: 'copy' }, { label: 'Colar', role: 'paste' },
      { label: 'Selecionar tudo', role: 'selectAll' },
    ] },
    { label: 'Exibir', submenu: [
      { label: 'Recarregar', role: 'reload' }, { type: 'separator' },
      { label: 'Aumentar', role: 'zoomIn' }, { label: 'Diminuir', role: 'zoomOut' }, { label: 'Tamanho original', role: 'resetZoom' },
      { type: 'separator' }, { label: 'Tela cheia', role: 'togglefullscreen' },
    ] },
  ]));
}

function abrirJanela(endereco) {
  janela = new BrowserWindow({
    width: 1280, height: 840, minWidth: 380, minHeight: 560, show: false,
    title: 'CentralizaAI', backgroundColor: '#1d1812', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const { webContents } = janela;
  // Só as telas do app abrem aqui. Endereços de fora vão para o navegador da pessoa.
  webContents.setWindowOpenHandler(({ url }) => { abrirFora(url); return { action: 'deny' }; });
  webContents.on('will-navigate', (evento, url) => {
    if (new URL(url).origin !== endereco) { evento.preventDefault(); abrirFora(url); }
  });
  janela.once('ready-to-show', () => janela.show());
  janela.loadURL(`${endereco}/inicio`);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { encerrando = true; });
  app.on('will-quit', () => servidor?.kill());
  app.whenReady().then(async () => {
    montarMenu();
    session.defaultSession.setPermissionRequestHandler((_, __, responder) => responder(false));
    abrirJanela(await subirServidor());
  }).catch((erro) => {
    try { fs.appendFileSync(registro, `\n${erro?.stack ?? erro}\n`); } catch {}
    falhar('Não foi possível iniciar o aplicativo.');
  });
}
