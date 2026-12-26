import { limitesDoMes, type Data } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { resumir, somar } from './calculos.ts';
import type { Lancamento } from './tipos.ts';

/** Soma meses a um AAAA-MM. */
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export const mesValido = (t?: string): t is string => /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(t ?? '');

export function porCategoria(lancamentos: Lancamento[]) {
  const saidas = lancamentos.filter((l) => l.tipo === 'saida');
  const total = somar(saidas.map((l) => l.centavos));
  const mapa = new Map<string, number>();
  for (const l of saidas) mapa.set(l.categoria, (mapa.get(l.categoria) ?? 0) + l.centavos);
  return [...mapa].map(([categoria, centavos]) => ({ categoria, centavos, percentual: Math.round((centavos / total) * 100) }))
    .sort((a, b) => b.centavos - a.centavos || a.categoria.localeCompare(b.categoria, 'pt-BR'));
}

export function montarRelatorio(mes: string, lancamentos: Lancamento[], hoje: Data) {
  const doMes = (m: string) => lancamentos.filter((l) => l.data.startsWith(m));
  const meses = [-5, -4, -3, -2, -1, 0].map((n) => somarMeses(mes, n))
    .map((m) => ({ mes: m, quantidade: doMes(m).length, ...resumir(doMes(m)) }))
    .filter((m) => m.quantidade > 0);
  const anterior = meses.find((m) => m.mes === somarMeses(mes, -1));
  const atual = resumir(doMes(mes));
  const antes = new Map(porCategoria(doMes(somarMeses(mes, -1))).map((c) => [c.categoria, c.centavos]));
  const categorias = porCategoria(doMes(mes));
  const aumentos = anterior ? categorias.map((c) => ({ categoria: c.categoria, diferenca: c.centavos - (antes.get(c.categoria) ?? 0) })).filter((c) => c.diferenca > 0)
    .sort((a, b) => b.diferenca - a.diferenca).slice(0, 3) : [];
  return {
    mes, quantidade: doMes(mes).length, ...atual, categorias, meses, aumentos,
    emAndamento: hoje.startsWith(mes) && hoje < limitesDoMes(hoje).ate,
    diferencaDeSaidas: anterior ? atual.saidas - anterior.saidas : null,
  };
}
export type Relatorio = ReturnType<typeof montarRelatorio>;

/** Só totais já calculados e formatados. Descrições de lançamentos nunca saem do computador por aqui. */
export function dadosParaExplicar(r: Relatorio) {
  return {
    mes: r.mes, mes_em_andamento: r.emAndamento,
    entradas: emReais(r.entradas), saidas: emReais(r.saidas), resultado: emReais(r.saldo),
    gastos_por_categoria: r.categorias.map((c) => ({ categoria: c.categoria, valor: emReais(c.centavos), percentual: `${c.percentual}%` })),
    meses: r.meses.map((m) => ({ mes: m.mes, entradas: emReais(m.entradas), saidas: emReais(m.saidas), resultado: emReais(m.saldo) })),
    diferenca_de_saidas_para_o_mes_anterior: r.diferencaDeSaidas === null ? 'sem dados do mês anterior' : emReais(r.diferencaDeSaidas),
    maiores_aumentos: r.aumentos.map((a) => ({ categoria: a.categoria, aumento: emReais(a.diferenca) })),
  };
}

const numeros = (t: string) => (t.replace(/[\u00a0\u202f]/g, ' ').match(/R\$ ?\d[\d.]*(?:,\d+)?|\d[\d.]*(?:,\d+)? ?%/g) ?? [])
  .map((n) => n.replace(/\s/g, '').replace(/\.$/, '').replace(/,00$/, ''));

/** Devolve os valores e percentuais que a IA escreveu e que não existem nos dados. */
export function numerosEstranhos(explicacao: string, dados: unknown): string[] {
  const permitidos = new Set(numeros(JSON.stringify(dados)));
  return [...new Set(numeros(explicacao))].filter((n) => !permitidos.has(n));
}
