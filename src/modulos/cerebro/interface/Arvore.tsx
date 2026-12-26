'use client';
import Link from 'next/link';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { excluirPasta } from './acoes.ts';
import { MenuDaArvore, type Local } from './MenuDaArvore.tsx';

export type Folha = { caminho: string; titulo: string; pasta: string; versao: number; href: string };
type Props = { pastas: string[]; folhas: Folha[]; atual?: string; filtrando: boolean; acoes: ReactNode };

const acima = (caminho = '') => caminho.split('/').slice(0, -1).map((_, i, p) => p.slice(0, i + 1).join('/'));

export function Arvore({ pastas, folhas, atual, filtrando, acoes }: Props) {
  const [abertas, setAbertas] = useState(() => new Set(acima(atual)));
  const [recentes, setRecentes] = useState(false);
  useEffect(() => setAbertas((a) => new Set([...a, ...acima(atual)])), [atual]);

  const [menu, setMenu] = useState<Local | null>(null);
  // Continua valendo depois que o menu fecha, enquanto a janela de criação está aberta.
  const [alvo, setAlvo] = useState('');
  const abrirMenu = (e: MouseEvent) => {
    const origem = e.target as HTMLElement;
    if (origem.closest('dialog')) return;
    e.preventDefault();
    const pasta = origem.closest<HTMLElement>('[data-pasta]')?.dataset.pasta ?? '';
    setAlvo(pasta);
    setMenu({ x: e.clientX, y: e.clientY, pasta, origem: origem.closest<HTMLElement>('a, button') });
  };

  const alternar = (pasta: string) => setAbertas((a) => {
    const nova = new Set(a);
    if (!nova.delete(pasta)) nova.add(pasta);
    return nova;
  });

  const nivel = (dentro: string): ReactNode => {
    const filhas = pastas.filter((p) => acima(p).at(-1) === (dentro || undefined)
      && (!filtrando || folhas.some((f) => f.caminho.startsWith(`${p}/`))));
    const arquivos = folhas.filter((f) => f.pasta === dentro)
      .sort((a, b) => (recentes ? b.versao - a.versao : a.titulo.localeCompare(b.titulo, 'pt-BR', { numeric: true })));
    if (dentro && !filhas.length && !arquivos.length) {
      return <div className="sem-itens" data-pasta={dentro}>Pasta vazia
        <Dialogo rotulo="Excluir" nome={`Excluir a pasta ${dentro}`} titulo={`Excluir a pasta “${dentro}”?`} acao={excluirPasta} confirmar="Excluir" estilo="perigo">
          <input type="hidden" name="pasta" defaultValue={dentro} /><p>A pasta está vazia. Nenhuma anotação será apagada.</p>
        </Dialogo>
      </div>;
    }
    return (
      <ul data-pasta={dentro}>
        {filhas.map((p) => {
          const aberta = filtrando || abertas.has(p);
          return (
            <li key={p}>
              <button type="button" className="pasta" data-pasta={p} aria-expanded={aberta} onClick={() => alternar(p)}><Icone nome="seta" />{p.split('/').at(-1)}</button>
              {aberta && nivel(p)}
            </li>
          );
        })}
        {arquivos.map((f) => <li key={f.caminho}><Link href={f.href} aria-current={f.caminho === atual ? 'page' : undefined}>{f.titulo}</Link></li>)}
      </ul>
    );
  };

  return (
    <>
      <div className="atalhos">
        {acoes}
        <button type="button" className="botao icone-so" aria-pressed={recentes} aria-label="Mostrar as mais recentes primeiro" title="Mostrar as mais recentes primeiro" onClick={() => setRecentes(!recentes)}><Icone nome="ordenar" /></button>
      </div>
      <div className="arvore" onContextMenu={abrirMenu}>
        {pastas.length + folhas.length === 0 || (filtrando && !folhas.length)
          ? <p className="sem-itens">{filtrando ? 'Nenhuma anotação encontrada.' : 'Nenhuma anotação ainda.'}</p>
          : nivel('')}
      </div>
      <MenuDaArvore local={menu} pasta={alvo} fechar={() => setMenu(null)} aoCriarEm={(p) => { if (p) setAbertas((a) => new Set([...a, ...acima(`${p}/`)])); }} />
    </>
  );
}
