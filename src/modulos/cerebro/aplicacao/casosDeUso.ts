import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { interpretar, normalizar, trocarLink, validarNome, type Anotacao } from '../dominio/anotacao.ts';
import { montarGrafo } from '../dominio/grafo.ts';
import type { RepositorioDeAnotacoes } from './contratos.ts';

export type Busca = { texto?: string; pasta?: string; tag?: string };
const igual = (a: string, b: string) => normalizar(a) === normalizar(b);

export function criarCerebro(repositorio: RepositorioDeAnotacoes) {
  const todas = () => repositorio.listar().map(interpretar).sort((a, b) => b.versao - a.versao);

  function existente(caminho: string): Anotacao {
    const arquivo = repositorio.ler(caminho);
    if (!arquivo) throw new ErroDeValidacao('Esta anotação não existe mais. Atualize a página.');
    return interpretar(arquivo);
  }

  function destino(titulo: string, pasta: string, atual?: string): string {
    const nome = validarNome(titulo);
    if (pasta && !repositorio.pastas().includes(pasta)) throw new ErroDeValidacao('Esta pasta não existe mais.');
    if (todas().some((a) => a.caminho !== atual && igual(a.titulo, nome))) {
      throw new ErroDeValidacao('Já existe uma anotação com esse nome. Os links precisam de nomes únicos.');
    }
    return pasta ? `${pasta}/${nome}.md` : `${nome}.md`;
  }

  return {
    pastas: () => repositorio.pastas(),
    tags: () => [...new Set(todas().flatMap((a) => a.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    listar({ texto = '', pasta, tag }: Busca = {}) {
      const termo = normalizar(texto.trim());
      return todas().filter((a) =>
        (!termo || normalizar(`${a.titulo}\n${a.texto}`).includes(termo))
        && (pasta === undefined || a.pasta === pasta)
        && (!tag || a.tags.includes(tag)));
    },
    grafo: () => montarGrafo(todas()),
    abrir(caminho: string) {
      const arquivo = repositorio.ler(caminho);
      if (!arquivo) return undefined;
      const anotacao = interpretar(arquivo);
      const lista = todas();
      return {
        ...anotacao,
        apontamPara: lista.filter((a) => a.caminho !== caminho && a.links.some((l) => igual(l, anotacao.titulo))),
        destinos: Object.fromEntries(anotacao.links.map((l) => [l, lista.find((a) => igual(a.titulo, l))?.caminho ?? null])),
      };
    },
    criar(titulo: string, pasta: string, texto = ''): string {
      const caminho = destino(titulo, pasta);
      repositorio.gravar(caminho, texto);
      return caminho;
    },
    salvar(caminho: string, texto: string, versao: number): number {
      if (existente(caminho).versao !== versao) {
        throw new ErroDeValidacao('Este arquivo foi alterado fora daqui. Copie seu texto e recarregue a página para não perder nenhuma versão.');
      }
      return repositorio.gravar(caminho, texto);
    },
    renomear(caminho: string, titulo: string, pasta: string): string {
      const anotacao = existente(caminho);
      const novo = destino(titulo, pasta, caminho);
      if (novo === caminho) return caminho;
      repositorio.mover(caminho, novo);
      const nome = titulo.trim();
      if (nome !== anotacao.titulo) {
        for (const a of todas()) {
          const texto = trocarLink(a.texto, anotacao.titulo, nome);
          if (texto !== a.texto) repositorio.gravar(a.caminho, texto);
        }
      }
      return novo;
    },
    excluir(caminho: string) {
      existente(caminho);
      repositorio.descartar(caminho);
    },
    criarPasta(nome: string, dentro = '') {
      if (dentro && !repositorio.pastas().includes(dentro)) throw new ErroDeValidacao('Esta pasta não existe mais.');
      const limpo = `${dentro && `${dentro}/`}${validarNome(nome)}`;
      if (repositorio.pastas().some((p) => igual(p, limpo))) throw new ErroDeValidacao('Já existe uma pasta com esse nome.');
      repositorio.criarPasta(limpo);
    },
    excluirPasta(pasta: string) {
      if (!repositorio.pastas().includes(pasta)) throw new ErroDeValidacao('Esta pasta não existe mais.');
      if (todas().some((a) => a.caminho.startsWith(`${pasta}/`)) || repositorio.pastas().some((p) => p.startsWith(`${pasta}/`))) {
        throw new ErroDeValidacao('Mova ou exclua o conteúdo da pasta antes.');
      }
      repositorio.excluirPasta(pasta);
    },
  };
}
