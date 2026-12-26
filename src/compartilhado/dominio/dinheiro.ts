import { ErroDeValidacao } from './erros.ts';

// Valores são sempre inteiros em centavos, para não acumular erro de arredondamento.
const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const emReais = (centavos: number) => formato.format(centavos / 100);

export const paraCampo = (centavos: number) =>
  (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

export function lerReais(texto: string): number {
  const limpo = texto.replace(/^\s*R\$/, '').trim();
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(limpo)) {
    throw new ErroDeValidacao('Informe o valor no formato 1.234,56.');
  }
  const [inteiro, decimais = ''] = limpo.replaceAll('.', '').split(',');
  const centavos = Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
  if (centavos > 99_999_999_999_99) throw new ErroDeValidacao('O valor é alto demais.');
  return centavos;
}
