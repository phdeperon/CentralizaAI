export type Tema = 'claro' | 'escuro';
export const lerTema = (valor?: string): Tema | undefined => (valor === 'claro' || valor === 'escuro' ? valor : undefined);
