export type OrdemDeValor = 'maior' | 'menor' | null;

/** Primeiro clique: maior valor. Segundo: menor. Terceiro: volta à ordem original, por data. */
export const proximaOrdem = (ordem: OrdemDeValor): OrdemDeValor => (ordem === null ? 'maior' : ordem === 'maior' ? 'menor' : null);

/** Compara só a quantia, sem separar entradas de saídas. Valores iguais mantêm a ordem em que estavam. */
export function ordenarPorValor<T extends { centavos: number }>(itens: T[], ordem: OrdemDeValor): T[] {
  if (!ordem) return itens;
  return [...itens].sort((a, b) => (ordem === 'maior' ? b.centavos - a.centavos : a.centavos - b.centavos));
}
