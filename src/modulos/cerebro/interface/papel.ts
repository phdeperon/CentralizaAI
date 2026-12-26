export const FONTES = {
  manuscrita: { nome: 'Manuscrita', familia: 'var(--manuscrita)', ajuste: 0.27 },
  serifada: { nome: 'Serifada', familia: 'var(--serifada)', ajuste: 0.43 },
  semserifa: { nome: 'Sem serifa', familia: 'var(--texto)', ajuste: 0.35 },
  mono: { nome: 'Monoespaçada', familia: 'var(--mono)', ajuste: 0.36 },
};
export type Fonte = keyof typeof FONTES;
export type Papel = { fonte: Fonte; tamanho: number };

export const PAPEL_PADRAO: Papel = { fonte: 'manuscrita', tamanho: 20 };

export function lerPapel(texto?: string): Papel {
  const [fonte, tamanho] = (texto ?? '').split(':');
  const n = Number(tamanho);
  return Object.hasOwn(FONTES, fonte) && Number.isInteger(n) && n >= 16 && n <= 28 ? { fonte: fonte as Fonte, tamanho: n } : PAPEL_PADRAO;
}

/** O ajuste posiciona a linha logo abaixo da base das letras de cada fonte. */
export function estiloDoPapel({ fonte, tamanho }: Papel) {
  const altura = Math.round(tamanho * 1.7);
  const linha = Math.round(altura / 2 + FONTES[fonte].ajuste * tamanho) + 3;
  return { '--fonte': FONTES[fonte].familia, '--tamanho': `${tamanho}px`, '--altura': `${altura}px`, '--desloca': `${linha - altura}px` };
}
