import { emTransacao, type Banco } from '../../../compartilhado/infraestrutura/banco.ts';
import type { RepositorioFinanceiro } from '../aplicacao/contratos.ts';
import type { Assinatura } from '../dominio/assinatura.ts';
import type { Extrato, Proposta } from '../dominio/extrato.ts';
import type { Conferencia, SaldoInformado } from '../dominio/saldo.ts';
import type { Conta, Investimento, Lancamento } from '../dominio/tipos.ts';

const CONTA = 'id, descricao, centavos, vencimento, categoria, paga_em AS pagaEm, compra, parcela, parcelas';

export function repositorioSqlite(banco: () => Banco): RepositorioFinanceiro {
  const um = <T>(sql: string, id: string) => banco().prepare(sql).get(id) as T | undefined;
  // O SQLite devolve linhas sem protótipo, que o Next não aceita enviar ao navegador.
  const todos = <T>(sql: string, ...valores: string[]) => banco().prepare(sql).all(...valores).map((l) => ({ ...l })) as T[];
  const excluir = (tabela: string) => (id: string) => { banco().prepare(`DELETE FROM ${tabela} WHERE id = ?`).run(id); };

  const transacao = <T>(fazer: () => T): T => emTransacao(banco(), fazer);

  return {
    contas: {
      gravar(c) {
        banco().prepare(`INSERT INTO contas (id, descricao, centavos, vencimento, categoria, paga_em, compra, parcela, parcelas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET
          descricao = excluded.descricao, centavos = excluded.centavos, vencimento = excluded.vencimento,
          categoria = excluded.categoria, paga_em = excluded.paga_em`)
          .run(c.id, c.descricao, c.centavos, c.vencimento, c.categoria, c.pagaEm, c.compra, c.parcela, c.parcelas);
      },
      buscar: (id) => um<Conta>(`SELECT ${CONTA} FROM contas WHERE id = ?`, id),
      excluir: excluir('contas'),
      listar: () => todos<Conta>(`SELECT ${CONTA} FROM contas ORDER BY vencimento, descricao`),
    },
    lancamentos: {
      gravar(l) {
        banco().prepare(`INSERT INTO lancamentos VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET
          tipo = excluded.tipo, descricao = excluded.descricao, centavos = excluded.centavos,
          data = excluded.data, categoria = excluded.categoria`)
          .run(l.id, l.tipo, l.descricao, l.centavos, l.data, l.categoria);
      },
      buscar: (id) => um<Lancamento>('SELECT * FROM lancamentos WHERE id = ?', id),
      excluir: excluir('lancamentos'),
      listar(f) {
        const condicoes = ['data BETWEEN ? AND ?'];
        const valores: string[] = [f.de, f.ate];
        if (f.categoria) { condicoes.push('categoria = ?'); valores.push(f.categoria); }
        if (f.tipo) { condicoes.push('tipo = ?'); valores.push(f.tipo); }
        return todos<Lancamento>(`SELECT * FROM lancamentos WHERE ${condicoes.join(' AND ')} ORDER BY data DESC, rowid DESC`, ...valores);
      },
      categorias: () => todos<{ categoria: string }>('SELECT DISTINCT categoria FROM lancamentos UNION SELECT categoria FROM contas ORDER BY 1').map((l) => l.categoria),
    },
    investimentos: {
      gravar(i) {
        banco().prepare(`INSERT INTO investimentos VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET
          nome = excluded.nome, tipo = excluded.tipo, investido = excluded.investido, atual = excluded.atual, data = excluded.data`)
          .run(i.id, i.nome, i.tipo, i.investido, i.atual, i.data);
      },
      buscar: (id) => um<Investimento>('SELECT * FROM investimentos WHERE id = ?', id),
      excluir: excluir('investimentos'),
      listar: () => todos<Investimento>('SELECT * FROM investimentos ORDER BY atual DESC, nome'),
    },
    assinaturas: {
      gravar(a) {
        banco().prepare(`INSERT INTO assinaturas (id, nome, centavos, renovacao, ciclo, imagem) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET
          nome = excluded.nome, centavos = excluded.centavos, renovacao = excluded.renovacao, ciclo = excluded.ciclo, imagem = excluded.imagem`)
          .run(a.id, a.nome, a.centavos, a.renovacao, a.ciclo, a.imagem);
      },
      buscar: (id) => um<Assinatura>('SELECT * FROM assinaturas WHERE id = ?', id),
      excluir: excluir('assinaturas'),
      listar: () => todos<Assinatura>('SELECT * FROM assinaturas ORDER BY nome'),
    },
    saldo: {
      ler: () => todos<SaldoInformado>('SELECT centavos, data FROM saldo_da_conta')[0],
      gravar(s) {
        banco().prepare('INSERT INTO saldo_da_conta VALUES (1, ?, ?) ON CONFLICT (unico) DO UPDATE SET centavos = excluded.centavos, data = excluded.data').run(s.centavos, s.data);
      },
    },
    conferencias: {
      gravar(c) {
        banco().prepare('INSERT INTO conferencias VALUES (?, ?, ?, ?, ?, ?)').run(c.id, c.arquivo, c.de, c.ate, c.inicial, c.final);
      },
      listar: () => todos<Conferencia>('SELECT * FROM conferencias ORDER BY ate DESC, rowid DESC'),
      excluir: excluir('conferencias'),
    },
    extratos: {
      gravar(e, propostas) {
        transacao(() => {
          banco().prepare('INSERT INTO extratos VALUES (?, ?, ?, ?)').run(e.id, e.arquivo, JSON.stringify(e.avisos), e.criadoEm);
          const inserir = banco().prepare('INSERT INTO propostas VALUES (?, ?, ?, ?, ?, ?, ?)');
          for (const p of propostas) inserir.run(p.id, p.extrato, p.tipo, p.descricao, p.centavos, p.data, p.categoria);
        });
      },
      listar: () => todos<Omit<Extrato, 'avisos'> & { avisos: string }>('SELECT id, arquivo, avisos, criado_em AS criadoEm FROM extratos ORDER BY rowid')
        .map((e) => ({ ...e, avisos: JSON.parse(e.avisos) as string[], propostas: todos<Proposta>('SELECT * FROM propostas WHERE extrato = ? ORDER BY rowid', e.id) })),
      proposta: (id) => um<Proposta>('SELECT * FROM propostas WHERE id = ?', id),
      excluirProposta: excluir('propostas'),
      excluir(id) {
        banco().prepare('DELETE FROM propostas WHERE extrato = ?').run(id);
        banco().prepare('DELETE FROM extratos WHERE id = ?').run(id);
      },
    },
    transacao,
  };
}
