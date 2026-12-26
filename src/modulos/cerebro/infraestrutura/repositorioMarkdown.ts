import fs from 'node:fs';
import path from 'node:path';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import type { RepositorioDeAnotacoes } from '../aplicacao/contratos.ts';

const LIXEIRA = '.lixeira';

export function repositorioMarkdown(pastaRaiz: () => string): RepositorioDeAnotacoes {
  const raiz = () => {
    fs.mkdirSync(pastaRaiz(), { recursive: true });
    return pastaRaiz();
  };

  // O caminho vem do navegador: nada pode sair da pasta de anotações nem entrar em pastas ocultas.
  function absoluto(relativo: string): string {
    const partes = relativo.split('/');
    if (partes.some((p) => !p || p.startsWith('.') || /[\\:\x00]/.test(p))) throw new ErroDeValidacao('Caminho inválido.');
    return path.join(raiz(), ...partes);
  }

  function deArquivo(relativo: string): string {
    if (!/\.md$/i.test(relativo)) throw new ErroDeValidacao('Caminho inválido.');
    return absoluto(relativo);
  }

  function percorrer(pasta = ''): { arquivos: string[]; pastas: string[] } {
    const saida = { arquivos: [] as string[], pastas: [] as string[] };
    for (const item of fs.readdirSync(path.join(raiz(), pasta), { withFileTypes: true })) {
      if (item.name.startsWith('.')) continue;
      const caminho = pasta ? `${pasta}/${item.name}` : item.name;
      if (item.isDirectory()) {
        const dentro = percorrer(caminho);
        saida.pastas.push(caminho, ...dentro.pastas);
        saida.arquivos.push(...dentro.arquivos);
      } else if (item.isFile() && /\.md$/i.test(item.name)) saida.arquivos.push(caminho);
    }
    return saida;
  }

  function ler(caminho: string) {
    const arquivo = deArquivo(caminho);
    try {
      return { caminho, texto: fs.readFileSync(arquivo, 'utf8').replaceAll('\r\n', '\n'), versao: fs.statSync(arquivo).mtimeMs };
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw erro;
    }
  }

  return {
    listar: () => percorrer().arquivos.flatMap((c) => ler(c) ?? []),
    pastas: () => percorrer().pastas.sort((a, b) => a.localeCompare(b, 'pt-BR')),
    ler,
    gravar(caminho, texto) {
      const arquivo = deArquivo(caminho);
      const temporario = path.join(path.dirname(arquivo), `.${path.basename(arquivo)}.tmp`);
      fs.writeFileSync(temporario, texto);
      fs.renameSync(temporario, arquivo);
      return fs.statSync(arquivo).mtimeMs;
    },
    mover: (de, para) => fs.renameSync(deArquivo(de), deArquivo(para)),
    descartar(caminho) {
      const lixeira = path.join(raiz(), LIXEIRA);
      fs.mkdirSync(lixeira, { recursive: true });
      fs.renameSync(deArquivo(caminho), path.join(lixeira, `${Date.now()} ${path.posix.basename(caminho)}`));
    },
    criarPasta: (pasta) => { fs.mkdirSync(absoluto(pasta)); },
    excluirPasta: (pasta) => fs.rmdirSync(absoluto(pasta)),
  };
}
