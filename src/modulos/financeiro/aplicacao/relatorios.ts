import { limitesDoMes } from '../../../compartilhado/dominio/datas.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { dadosParaExplicar, mesValido, montarRelatorio, numerosEstranhos, somarMeses } from '../dominio/relatorio.ts';
import type { Dependencias, EscritorDeRelatorio } from './contratos.ts';

export function criarRelatorios({ repositorio, hoje, escritor }: Dependencias & { escritor: EscritorDeRelatorio }) {
  function montar(mes?: string) {
    const escolhido = mesValido(mes) ? mes : hoje().slice(0, 7);
    const lancamentos = repositorio.lancamentos.listar({ de: `${somarMeses(escolhido, -5)}-01`, ate: limitesDoMes(`${escolhido}-01`).ate });
    return montarRelatorio(escolhido, lancamentos, hoje());
  }
  return {
    montar,
    async explicar(mes: string): Promise<string> {
      const relatorio = montar(mes);
      if (!relatorio.quantidade) throw new ErroDeValidacao('Não há lançamentos neste mês para explicar.');
      const dados = dadosParaExplicar(relatorio);
      const texto = (await escritor.explicar(dados)).trim();
      const estranhos = numerosEstranhos(texto, dados);
      if (!texto || estranhos.length) {
        throw new ErroDeValidacao(`A explicação foi descartada porque ${texto ? `citou números que não estão no relatório (${estranhos.join(', ')})` : 'veio vazia'}. Tente gerar de novo.`);
      }
      return texto;
    },
  };
}
