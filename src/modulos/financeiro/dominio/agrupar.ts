/** Junta as contas da mesma compra. A primeira da lista representa o grupo e a ordem original é mantida. */
export function agruparPorCompra<T extends { id: string; compra: string | null }>(contas: T[]): { chave: string; principal: T; outras: T[] }[] {
  const grupos = new Map<string, T[]>();
  for (const c of contas) {
    const chave = c.compra ?? c.id;
    grupos.set(chave, [...(grupos.get(chave) ?? []), c]);
  }
  return [...grupos].map(([chave, [principal, ...outras]]) => ({ chave, principal, outras }));
}
