import { banco } from './banco.ts';

export function lerPreferencia(chave: string): string | undefined {
  const linha = banco().prepare('SELECT valor FROM preferencias WHERE chave = ?').get(chave) as { valor: string } | undefined;
  return linha?.valor;
}

export function gravarPreferencia(chave: string, valor: string) {
  banco().prepare('INSERT INTO preferencias VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor').run(chave, valor);
}
