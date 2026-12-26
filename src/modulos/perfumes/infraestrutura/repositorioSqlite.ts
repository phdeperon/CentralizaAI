import { emTransacao, type Banco } from '../../../compartilhado/infraestrutura/banco.ts';
import type { RepositorioDePerfumes } from '../aplicacao/casosDeUso.ts';
import type { Perfume } from '../dominio/perfume.ts';

export function repositorioSqlite(banco: () => Banco): RepositorioDePerfumes {
  return {
    gravar(p) {
      banco().prepare(`INSERT INTO perfumes VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET
        nome = excluded.nome, centavos = excluded.centavos, imagem = excluded.imagem`).run(p.id, p.nome, p.centavos, p.imagem);
    },
    buscar: (id) => banco().prepare('SELECT * FROM perfumes WHERE id = ?').get(id) as Perfume | undefined,
    // O SQLite devolve linhas sem protótipo, que o Next não aceita enviar ao navegador.
    listar: () => banco().prepare('SELECT * FROM perfumes').all().map((l) => ({ ...l })) as Perfume[],
    excluir: (id) => { banco().prepare('DELETE FROM perfumes WHERE id = ?').run(id); },
    transacao: (fazer) => emTransacao(banco(), fazer),
  };
}
