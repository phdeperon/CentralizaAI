import { randomUUID } from 'node:crypto';
import type { Album, Imagem } from '../dominio/imagem.ts';
import { banco, type Banco } from './banco.ts';

/** Ficam no banco, para entrarem nas cópias de segurança junto com o resto. */
export function criarAlbum(abrir: () => Banco): Album & { ler(id: string): Imagem | undefined } {
  return {
    guardar({ tipo, dados }) {
      const id = randomUUID();
      abrir().prepare('INSERT INTO imagens VALUES (?, ?, ?)').run(id, tipo, dados);
      return id;
    },
    excluir: (id) => { abrir().prepare('DELETE FROM imagens WHERE id = ?').run(id); },
    ler: (id) => abrir().prepare('SELECT tipo, dados FROM imagens WHERE id = ?').get(id) as Imagem | undefined,
  };
}
export const album = criarAlbum(banco);
