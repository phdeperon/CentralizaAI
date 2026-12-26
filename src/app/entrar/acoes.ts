'use server';
import { redirect } from 'next/navigation';
import { gravarPreferencia, lerPreferencia } from '../../compartilhado/infraestrutura/preferencias.ts';
import { conferirSenha, protegerSenha } from '../../compartilhado/infraestrutura/senha.ts';
import { abrirSessao, encerrarSessao, senhaCriada } from '../../compartilhado/infraestrutura/sessao.ts';

export type EstadoDaEntrada = { erro?: string };
const falhas = { total: 0, ate: 0 };

export async function criarSenha(_: EstadoDaEntrada, dados: FormData): Promise<EstadoDaEntrada> {
  if (process.env.CENTRALIZA_REDE) return { erro: 'Crie a senha no computador onde o app está instalado.' };
  if (senhaCriada()) return { erro: 'A senha já foi criada. Recarregue a página.' };
  const senha = String(dados.get('senha') ?? '');
  if (senha.length < 8) return { erro: 'Use pelo menos 8 caracteres.' };
  if (senha.length > 200) return { erro: 'Use até 200 caracteres.' };
  if (senha !== dados.get('repetir')) return { erro: 'As senhas não são iguais.' };
  gravarPreferencia('senha', protegerSenha(senha));
  await abrirSessao();
  redirect('/inicio');
}

export async function entrar(_: EstadoDaEntrada, dados: FormData): Promise<EstadoDaEntrada> {
  const guardada = lerPreferencia('senha');
  if (!guardada) return { erro: 'Nenhuma senha foi criada. Recarregue a página.' };
  if (Date.now() < falhas.ate) return { erro: 'Muitas tentativas. Espere um minuto e tente de novo.' };
  if (!conferirSenha(String(dados.get('senha') ?? '').slice(0, 200), guardada)) {
    if (++falhas.total >= 5) { falhas.total = 0; falhas.ate = Date.now() + 60_000; }
    return { erro: 'Senha incorreta.' };
  }
  falhas.total = 0;
  await abrirSessao();
  redirect('/inicio');
}

export async function sair() {
  await encerrarSessao();
  redirect('/entrar');
}
