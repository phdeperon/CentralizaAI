import { revalidatePath } from 'next/cache';
import { ErroDeValidacao } from '../dominio/erros.ts';
import { exigirSessao } from '../infraestrutura/sessao.ts';

export type Resposta = { erro?: string; ir?: string };

/** Confere a sessão, executa e transforma erros de validação em mensagem para a tela. */
export async function executar<T extends object = Resposta>(fazer: () => T | void | Promise<T | void>): Promise<T & Resposta> {
  await exigirSessao();
  try {
    const resposta = (await fazer()) ?? {};
    revalidatePath('/', 'layout');
    return resposta as T & Resposta;
  } catch (erro) {
    if (erro instanceof ErroDeValidacao) return { erro: erro.message } as T & Resposta;
    console.error(erro);
    return { erro: 'Não foi possível concluir. Tente de novo.' } as T & Resposta;
  }
}

export const campo = (dados: FormData, nome: string) => String(dados.get(nome) ?? '');
