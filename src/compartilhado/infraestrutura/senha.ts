import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function protegerSenha(senha: string): string {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(senha, sal, 64).toString('hex')}`;
}

export function conferirSenha(senha: string, guardada: string): boolean {
  const [sal, resumo] = guardada.split(':').map((p) => Buffer.from(p, 'hex'));
  return timingSafeEqual(scryptSync(senha, sal, 64), resumo);
}
