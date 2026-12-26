import { normalizar, type Anotacao } from './anotacao.ts';

/** Sem caminho quando o link aponta para uma anotação que ainda não existe. */
export type Ponto = { titulo: string; caminho: string | null; ligacoes: number; x: number; y: number };
export type Grafo = { pontos: Ponto[]; linhas: [number, number][] };

export function montarGrafo(anotacoes: Anotacao[]): Grafo {
  const pontos: Ponto[] = [];
  const indice = new Map<string, number>();
  const incluir = (titulo: string, caminho: string | null) => {
    // Espiral como posição inicial: o mesmo conjunto de anotações gera sempre o mesmo desenho.
    const i = pontos.length;
    const raio = 45 * Math.sqrt(i + 0.5);
    pontos.push({ titulo, caminho, ligacoes: 0, x: raio * Math.cos(i * 2.4), y: raio * Math.sin(i * 2.4) });
    if (!indice.has(normalizar(titulo))) indice.set(normalizar(titulo), i);
    return i;
  };
  const emOrdem = [...anotacoes].sort((a, b) => a.caminho.localeCompare(b.caminho, 'pt-BR'));
  const origens = emOrdem.map((a) => incluir(a.titulo, a.caminho));

  const vistas = new Set<string>();
  const linhas: [number, number][] = [];
  emOrdem.forEach((a, n) => {
    for (const link of a.links) {
      const de = origens[n];
      const para = indice.get(normalizar(link)) ?? incluir(link, null);
      const chave = `${Math.min(de, para)}-${Math.max(de, para)}`;
      if (de === para || vistas.has(chave)) continue;
      vistas.add(chave);
      linhas.push([de, para]);
      pontos[de].ligacoes++;
      pontos[para].ligacoes++;
    }
  });
  acomodar(pontos, linhas);
  return { pontos, linhas };
}

/** Todos se afastam, os ligados se aproximam e uma força leve mantém o conjunto junto. */
function acomodar(pontos: Ponto[], linhas: [number, number][]) {
  const DISTANCIA = 95;
  const voltas = Math.round(Math.min(250, Math.max(20, 3e7 / Math.max(1, pontos.length ** 2))));
  for (let volta = 0; volta < voltas; volta++) {
    const forca = pontos.map((p) => ({ x: -p.x * 0.12, y: -p.y * 0.12 }));
    for (let i = 0; i < pontos.length; i++) {
      for (let j = i + 1; j < pontos.length; j++) {
        const dx = pontos[i].x - pontos[j].x;
        const dy = pontos[i].y - pontos[j].y;
        const quadrado = dx * dx + dy * dy;
        // Só os próximos se empurram; assim, grupos sem ligação não vão parar longe um do outro.
        if (quadrado > (2.2 * DISTANCIA) ** 2) continue;
        const f = DISTANCIA ** 2 / Math.max(quadrado, 25);
        forca[i].x += dx * f; forca[i].y += dy * f;
        forca[j].x -= dx * f; forca[j].y -= dy * f;
      }
    }
    for (const [a, b] of linhas) {
      const dx = pontos[a].x - pontos[b].x;
      const dy = pontos[a].y - pontos[b].y;
      const f = Math.hypot(dx, dy) / DISTANCIA;
      forca[a].x -= dx * f; forca[a].y -= dy * f;
      forca[b].x += dx * f; forca[b].y += dy * f;
    }
    const limite = 40 * (1 - volta / voltas) + 0.5;
    pontos.forEach((p, i) => {
      const tamanho = Math.hypot(forca[i].x, forca[i].y) || 1;
      const passo = Math.min(tamanho, limite) / tamanho;
      p.x += forca[i].x * passo;
      p.y += forca[i].y * passo;
    });
  }
  for (const p of pontos) { p.x = Math.round(p.x * 10) / 10; p.y = Math.round(p.y * 10) / 10; }
}
