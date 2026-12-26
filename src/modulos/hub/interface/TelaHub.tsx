import Link from 'next/link';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { cerebro } from '../../cerebro/index.ts';
import { perfumes } from '../../perfumes/index.ts';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function TelaHub() {
  const anotacoes = cerebro.listar();
  const colecao = perfumes.consultar();
  const fotos = colecao.itens.filter((p) => p.imagem).slice(0, 4);
  return (
    <>
      <header className="topo"><div><h1>Meu Hub</h1><p>Escolha o que abrir</p></div></header>
      <div className="hub">
        <Link href="/cerebro" className="quadro anotacoes" data-passagem="Anotações">
          <h2>Anotações</h2>
          {anotacoes.length ? <ul>{anotacoes.slice(0, 5).map((a) => <li key={a.caminho}>{a.titulo}</li>)}</ul> : <p>Nenhuma anotação ainda.</p>}
          {anotacoes.length > 0 && <p className="resumo">{plural(anotacoes.length, 'anotação', 'anotações')}</p>}
        </Link>
        <Link href="/hub/perfumes" className="quadro perfumes" data-passagem="Meus Perfumes">
          <h2>Meus Perfumes</h2>
          {fotos.length > 0 && <div className="fotos">{fotos.map((p) => <img key={p.id} src={`/imagens/${p.imagem}`} alt="" />)}</div>}
          <p className="resumo">{colecao.itens.length ? `${plural(colecao.itens.length, 'perfume', 'perfumes')}, ${emReais(colecao.total)} no total` : 'Nenhum perfume cadastrado.'}</p>
        </Link>
      </div>
    </>
  );
}
