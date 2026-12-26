import { dataValida } from '../../../compartilhado/dominio/datas.ts';
import { lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import type { Lancamento, TipoDeLancamento } from './tipos.ts';

/** Lançamento sugerido pela leitura. Data e valor ficam vazios quando não puderam ser lidos: nada é adivinhado. */
export type Proposta = { id: string; extrato: string; tipo: TipoDeLancamento; descricao: string; centavos: number | null; data: string; categoria: string };
export type Extrato = { id: string; arquivo: string; avisos: string[]; criadoEm: string };

export type Leitura =
  | { legivel: false; motivo: string }
  | { legivel: true; avisos: string[]; propostas: Omit<Proposta, 'id' | 'extrato'>[]; saldos?: { inicial: number; final: number } };

const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
const texto = (v: unknown, limite = 120) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, limite) : '');

/** Lê um valor como aparece no extrato: "1.234,56", "-10,00", "10,00 D". */
export function valorImpresso(v: unknown): { centavos: number; negativo: boolean } | null {
  const t = texto(v).replace('−', '-');
  const numeros = t.match(/\d[\d.]*(,\d{2})?/g);
  if (numeros?.length !== 1) return null;
  try {
    return { centavos: lerReais(numeros[0]), negativo: /-|\(|\bD\b/i.test(t.replace(/R\$/i, '')) };
  } catch {
    return null;
  }
}

/** A resposta da IA é tratada como texto não confiável e conferida campo a campo. */
export function interpretarLeitura(bruto: unknown): Leitura {
  const r = objeto(bruto);
  if (r.legivel !== true) return { legivel: false, motivo: texto(r.motivo, 300) || 'Não foi possível reconhecer um extrato neste PDF.' };
  const linhas = Array.isArray(r.lancamentos) ? r.lancamentos.map(objeto) : [];
  const avisos: string[] = [];
  const propostas = linhas.flatMap((l) => {
    const valor = valorImpresso(l.valor);
    const descricao = texto(l.descricao);
    if (!descricao && !valor) return [];
    if (l.tipo !== 'entrada' && l.tipo !== 'saida') avisos.push(`Confira o tipo de “${descricao || 'sem descrição'}”: ele não ficou claro no extrato.`);
    return [{
      tipo: (l.tipo === 'entrada' ? 'entrada' : 'saida') as TipoDeLancamento,
      descricao,
      centavos: valor && valor.centavos > 0 ? valor.centavos : null,
      data: dataValida(texto(l.data)) ? texto(l.data) : '',
      categoria: texto(l.categoria) || 'Outros',
    }];
  });
  if (!propostas.length) return { legivel: false, motivo: 'O PDF foi lido, mas nenhum lançamento foi encontrado.' };

  const comSinal = (v: { centavos: number; negativo: boolean }) => (v.negativo ? -v.centavos : v.centavos);
  const inicial = valorImpresso(r.saldo_inicial);
  const final = valorImpresso(r.saldo_final);
  const saldos = inicial && final ? { inicial: comSinal(inicial), final: comSinal(final) } : undefined;
  if (saldos) {
    const movimento = propostas.reduce((s, p) => s + (p.tipo === 'entrada' ? 1 : -1) * (p.centavos ?? 0), 0);
    if (saldos.inicial + movimento !== saldos.final) {
      avisos.push('A soma dos lançamentos não bate com os saldos do extrato. Pode haver algum faltando ou lido errado.');
    }
  } else avisos.push('Os saldos não foram encontrados, então não deu para conferir a soma. Compare com o extrato original.');
  return { legivel: true, avisos, propostas, saldos };
}

/** Calculado a cada consulta, para sumir quando os lançamentos incompletos forem resolvidos. */
export function avisoDeIncompletos(propostas: Proposta[]): string[] {
  const n = propostas.filter((p) => !p.data || p.centavos === null || !p.descricao).length;
  return n ? [`${n === 1 ? '1 lançamento tem' : `${n} lançamentos têm`} campos que não puderam ser lidos. Preencha antes de confirmar.`] : [];
}

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\W+/g, ' ').trim();

/** Mesmo dia, valor e tipo já bastam para avisar, porque a descrição costuma mudar entre o banco e o registro manual. */
export function avisoDeDuplicado(p: Proposta, existentes: Lancamento[], propostas: Proposta[]): string | undefined {
  if (!p.data || p.centavos === null) return undefined;
  const igual = (o: { data: string; centavos: number | null; tipo: string }) => o.data === p.data && o.centavos === p.centavos && o.tipo === p.tipo;
  const registrado = existentes.find(igual);
  if (registrado) return `Possível duplicado: “${registrado.descricao}” já está registrado neste dia com o mesmo valor`;
  if (propostas.some((o) => o.id !== p.id && igual(o) && simples(o.descricao) === simples(p.descricao))) return 'Possível duplicado: aparece mais de uma vez na leitura';
  return undefined;
}
