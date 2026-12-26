import { limitesDoMes, somarDias, type Data } from '../../../compartilhado/dominio/datas.ts';

export type Periodo = { de: Data; ate: Data };
/** Enquanto só o primeiro dia foi escolhido, `ate` fica vazio. */
export type Selecao = { de: Data; ate: Data | null };

/** Os últimos dias, contando hoje. */
export const ultimosDias = (hoje: Data, dias: number): Periodo => ({ de: somarDias(hoje, 1 - dias), ate: hoje });

/** O primeiro clique começa um período, o segundo termina. A ordem dos cliques não importa. */
export function escolherDia(atual: Selecao, dia: Data): Selecao {
  if (atual.ate) return { de: dia, ate: null };
  return dia < atual.de ? { de: dia, ate: atual.de } : { de: atual.de, ate: dia };
}

/** Seis semanas, de domingo a sábado, que cobrem o mês da data. */
export function diasDaFolha(data: Data): Data[] {
  const { de } = limitesDoMes(data);
  const [a, m] = de.split('-').map(Number);
  const antes = new Date(a, m - 1, 1).getDay();
  return Array.from({ length: 42 }, (_, i) => somarDias(de, i - antes));
}

export function contarDias({ de, ate }: Periodo): number {
  const utc = (d: Data) => { const [a, m, dia] = d.split('-').map(Number); return Date.UTC(a, m - 1, dia); };
  return Math.round((utc(ate) - utc(de)) / 86_400_000) + 1;
}

/** Do primeiro ao último dia do mesmo mês. */
export function mesInteiro({ de, ate }: Periodo): boolean {
  const mes = limitesDoMes(de);
  return mes.de === de && mes.ate === ate;
}
