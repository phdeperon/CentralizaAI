import { ErroDeValidacao } from './erros.ts';

/** Data local no formato AAAA-MM-DD, que também ordena corretamente como texto. */
export type Data = string;

const dois = (n: number) => String(n).padStart(2, '0');

export const paraData = (d: Date): Data => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

export function dataValida(texto: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return paraData(d) === texto;
}

export function lerData(texto: string): Data {
  if (!dataValida(texto)) throw new ErroDeValidacao('Informe uma data válida.');
  return texto;
}

export const emBrasileiro = (data: Data) => data.split('-').reverse().join('/');

export function somarDias(data: Data, dias: number): Data {
  const [a, m, d] = data.split('-').map(Number);
  return paraData(new Date(a, m - 1, d + dias));
}

/** Mantém o dia. Se o mês de destino for mais curto, usa o último dia dele. */
export function somarMesesNaData(data: Data, meses: number): Data {
  const [a, m, d] = data.split('-').map(Number);
  const ultimo = new Date(a, m + meses, 0).getDate();
  return paraData(new Date(a, m - 1 + meses, Math.min(d, ultimo)));
}

export function limitesDoMes(data: Data): { de: Data; ate: Data } {
  const [a, m] = data.split('-').map(Number);
  return { de: `${data.slice(0, 7)}-01`, ate: paraData(new Date(a, m, 0)) };
}

export function porExtenso(data: Data): string {
  const [a, m, d] = data.split('-').map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texto[0].toUpperCase() + texto.slice(1);
}

export function nomeDoMes(data: Data): string {
  const [a, m] = data.split('-').map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
}
