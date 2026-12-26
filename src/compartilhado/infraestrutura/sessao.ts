import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { banco } from './banco.ts';
import { lerPreferencia } from './preferencias.ts';

const COOKIE = 'centraliza_sessao';
const TRINTA_DIAS = 30 * 24 * 60 * 60;
const resumir = (token: string) => createHash('sha256').update(token).digest('hex');

export const senhaCriada = () => lerPreferencia('senha') !== undefined;

export async function abrirSessao() {
  const token = randomBytes(32).toString('hex');
  banco().prepare('DELETE FROM sessoes WHERE expira < ?').run(Date.now());
  banco().prepare('INSERT INTO sessoes VALUES (?, ?)').run(resumir(token), Date.now() + TRINTA_DIAS * 1000);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: TRINTA_DIAS });
}

export async function encerrarSessao() {
  const jarra = await cookies();
  const token = jarra.get(COOKIE)?.value;
  if (token) banco().prepare('DELETE FROM sessoes WHERE resumo = ?').run(resumir(token));
  jarra.delete(COOKIE);
}

export async function temSessao(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  return banco().prepare('SELECT 1 FROM sessoes WHERE resumo = ? AND expira > ?').get(resumir(token), Date.now()) !== undefined;
}

/** Toda página e toda ação chamam esta função: esconder a tela não basta para proteger os dados. */
export async function exigirSessao() {
  if (!(await temSessao())) redirect('/entrar');
}
