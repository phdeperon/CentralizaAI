import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { paraData } from '../dominio/datas.ts';
import { pastaDeDados } from './caminhos.ts';

export type Banco = DatabaseSync;

// Cada item é aplicado uma única vez. Para mudar o banco, acrescente outro ao final.
const migracoes = [
  `CREATE TABLE preferencias (chave TEXT PRIMARY KEY, valor TEXT NOT NULL) STRICT;
   CREATE TABLE sessoes (resumo TEXT PRIMARY KEY, expira INTEGER NOT NULL) STRICT;
   CREATE TABLE contas (
     id TEXT PRIMARY KEY, descricao TEXT NOT NULL, centavos INTEGER NOT NULL CHECK (centavos > 0),
     vencimento TEXT NOT NULL, categoria TEXT NOT NULL, paga_em TEXT) STRICT;
   CREATE TABLE lancamentos (
     id TEXT PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')), descricao TEXT NOT NULL,
     centavos INTEGER NOT NULL CHECK (centavos > 0), data TEXT NOT NULL, categoria TEXT NOT NULL) STRICT;
   CREATE INDEX lancamentos_por_data ON lancamentos (data);
   CREATE TABLE investimentos (
     id TEXT PRIMARY KEY, nome TEXT NOT NULL, tipo TEXT NOT NULL, investido INTEGER NOT NULL CHECK (investido > 0),
     atual INTEGER NOT NULL CHECK (atual >= 0), data TEXT NOT NULL) STRICT;`,
  `CREATE TABLE extratos (id TEXT PRIMARY KEY, arquivo TEXT NOT NULL, avisos TEXT NOT NULL, criado_em TEXT NOT NULL) STRICT;
   CREATE TABLE propostas (
     id TEXT PRIMARY KEY, extrato TEXT NOT NULL REFERENCES extratos (id), tipo TEXT NOT NULL, descricao TEXT NOT NULL,
     centavos INTEGER, data TEXT NOT NULL, categoria TEXT NOT NULL) STRICT;`,
  `ALTER TABLE contas ADD COLUMN compra TEXT;
   ALTER TABLE contas ADD COLUMN parcela INTEGER;
   ALTER TABLE contas ADD COLUMN parcelas INTEGER;`,
  `CREATE TABLE saldo_da_conta (unico INTEGER PRIMARY KEY CHECK (unico = 1), centavos INTEGER NOT NULL, data TEXT NOT NULL) STRICT;
   CREATE TABLE conferencias (
     id TEXT PRIMARY KEY, arquivo TEXT NOT NULL, de TEXT NOT NULL, ate TEXT NOT NULL, inicial INTEGER NOT NULL, final INTEGER NOT NULL) STRICT;`,
  `CREATE TABLE imagens (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, dados BLOB NOT NULL) STRICT;
   CREATE TABLE perfumes (id TEXT PRIMARY KEY, nome TEXT NOT NULL, centavos INTEGER NOT NULL CHECK (centavos >= 0), imagem TEXT) STRICT;
   CREATE TABLE assinaturas (
     id TEXT PRIMARY KEY, nome TEXT NOT NULL, centavos INTEGER NOT NULL CHECK (centavos > 0), renovacao TEXT NOT NULL,
     ciclo TEXT NOT NULL CHECK (ciclo IN ('mensal', 'anual')), imagem TEXT) STRICT;`,
];

export function abrirBanco(arquivo: string): Banco {
  const banco = new DatabaseSync(arquivo);
  banco.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  const { user_version } = banco.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let v = user_version; v < migracoes.length; v++) {
    banco.exec(`BEGIN; ${migracoes[v]} PRAGMA user_version = ${v + 1}; COMMIT;`);
  }
  return banco;
}

/** Ou tudo é gravado, ou nada é. */
export function emTransacao<T>(banco: Banco, fazer: () => T): T {
  banco.exec('BEGIN IMMEDIATE');
  try {
    const resultado = fazer();
    banco.exec('COMMIT');
    return resultado;
  } catch (erro) {
    banco.exec('ROLLBACK');
    throw erro;
  }
}

/** Guarda uma cópia por dia e mantém as sete mais recentes. */
export function copiarBanco(banco: Banco, pasta: string, hoje = paraData(new Date())) {
  fs.mkdirSync(pasta, { recursive: true });
  const destino = path.join(pasta, `centraliza-${hoje}.db`);
  if (!fs.existsSync(destino)) banco.prepare('VACUUM INTO ?').run(destino);
  const copias = fs.readdirSync(pasta).filter((f) => /^centraliza-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const antiga of copias.slice(0, -7)) fs.unlinkSync(path.join(pasta, antiga));
}

const global_ = globalThis as typeof globalThis & { bancoCentraliza?: Banco };
let copiadoEm = '';

export function banco(): Banco {
  if (!global_.bancoCentraliza) {
    fs.mkdirSync(pastaDeDados(), { recursive: true });
    global_.bancoCentraliza = abrirBanco(path.join(pastaDeDados(), 'centraliza.db'));
  }
  const hoje = paraData(new Date());
  if (copiadoEm !== hoje) {
    copiadoEm = hoje;
    try {
      copiarBanco(global_.bancoCentraliza, path.join(pastaDeDados(), 'copias'), hoje);
    } catch (erro) {
      console.error('Não foi possível criar a cópia de segurança do banco.', erro);
    }
  }
  return global_.bancoCentraliza;
}
