import Link from 'next/link';
import type { ReactNode } from 'react';

type Props = { texto: string; destinos: Record<string, string | null> };

/** Mostra o Markdown básico linha por linha, para o texto continuar apoiado nas linhas do papel. */
export function Leitura({ texto, destinos }: Props) {
  const trecho = (linha: string): ReactNode[] => linha.split(/(\[\[[^\[\]\n]+\]\]|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('[[') && p.endsWith(']]')) {
      const [nome, apelido] = p.slice(2, -2).split('|');
      const caminho = destinos[nome.trim()];
      return caminho
        ? <Link key={i} href={`/cerebro?nota=${encodeURIComponent(caminho)}`}>{apelido ?? nome}</Link>
        : <span key={i} className="sem-destino" title="Esta anotação ainda não existe">{apelido ?? nome}</span>;
    }
    if (p.startsWith('**') && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
  return texto.split('\n').map((linha, i) => {
    const titulo = /^#{1,6}\s+(.*)/.exec(linha);
    if (titulo) return <h3 key={i}>{trecho(titulo[1])}</h3>;
    const item = /^\s*[-*]\s+(.*)/.exec(linha);
    if (item) return <p key={i} className="item">{trecho(item[1])}</p>;
    return <p key={i}>{linha ? trecho(linha) : '\u00a0'}</p>;
  });
}
