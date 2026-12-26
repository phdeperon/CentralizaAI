/** Sem acentos e em minúsculas, para comparar textos digitados de formas diferentes. */
export const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
