import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { trocarImagem, type Album } from '../../../compartilhado/dominio/imagem.ts';
import { lerTexto } from '../../../compartilhado/dominio/texto.ts';
import type { Perfume } from '../dominio/perfume.ts';

export interface RepositorioDePerfumes {
  gravar(perfume: Perfume): void;
  buscar(id: string): Perfume | undefined;
  listar(): Perfume[];
  excluir(id: string): void;
  transacao<T>(fazer: () => T): T;
}
type Dependencias = { repositorio: RepositorioDePerfumes; album: Album; novoId: () => string };
export type DadosDePerfume = { id?: string; nome: string; preco: string; imagem: string };

export function criarPerfumes({ repositorio, album, novoId }: Dependencias) {
  return {
    salvar(d: DadosDePerfume) {
      const atual = d.id ? repositorio.buscar(d.id) : undefined;
      if (d.id && !atual) throw new ErroDeValidacao('Este registro não existe mais. Atualize a página.');
      const dados = { id: atual?.id ?? novoId(), nome: lerTexto(d.nome, 'nome'), centavos: lerReais(d.preco) };
      repositorio.transacao(() => repositorio.gravar({ ...dados, imagem: trocarImagem(album, atual?.imagem ?? null, d.imagem) }));
    },
    excluir(id: string) {
      const imagem = repositorio.buscar(id)?.imagem;
      repositorio.transacao(() => { repositorio.excluir(id); if (imagem) album.excluir(imagem); });
    },
    consultar() {
      const itens = repositorio.listar().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      return { itens, total: itens.reduce((t, p) => t + p.centavos, 0) };
    },
  };
}
