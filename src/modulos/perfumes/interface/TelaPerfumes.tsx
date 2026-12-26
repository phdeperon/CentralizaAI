import Link from 'next/link';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { CampoValor } from '../../../compartilhado/interface/CampoValor.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { Excluir } from '../../../compartilhado/interface/Excluir.tsx';
import { NomeComImagem } from '../../../compartilhado/interface/NomeComImagem.tsx';
import { perfumes } from '../composicao.ts';
import type { Perfume } from '../dominio/perfume.ts';
import { buscarFotoDoPerfume, excluirPerfume, salvarPerfume } from './acoes.ts';

function Formulario({ perfume }: { perfume?: Perfume }) {
  return (
    <Dialogo rotulo={perfume ? 'Editar' : 'Novo perfume'} nome={perfume && `Editar ${perfume.nome}`} estilo={perfume ? 'texto' : 'principal'} titulo={perfume ? 'Editar perfume' : 'Novo perfume'} acao={salvarPerfume}>
      <input type="hidden" name="id" defaultValue={perfume?.id} />
      <NomeComImagem nome={perfume?.nome} imagem={perfume?.imagem} oQue="foto" exemplo="Marca e nome do perfume" fonte="à Época Cosméticos e ao Open Beauty Facts" buscar={buscarFotoDoPerfume} />
      <CampoValor rotulo="Preço (R$)" name="preco" centavos={perfume?.centavos} />
    </Dialogo>
  );
}

export function TelaPerfumes() {
  const { itens, total } = perfumes.consultar();
  return (
    <>
      <header className="topo">
        <div>
          <Link href="/hub" className="voltar">Meu Hub</Link>
          <h1>Meus Perfumes</h1>
          <p>{itens.length === 0 ? 'Sua coleção, com foto e preço' : `${itens.length === 1 ? '1 perfume' : `${itens.length} perfumes`}, ${emReais(total)} no total`}</p>
        </div>
        <Formulario />
      </header>
      {itens.length === 0
        ? <div className="vazio"><h2>Nenhum perfume cadastrado</h2><p>Escreva o nome do perfume e o app procura a foto. Você confere antes de salvar.</p></div>
        : <ul className="vitrine">{itens.map((p) => (
          <li key={p.id}>
            <div className="foto">{p.imagem ? <img src={`/imagens/${p.imagem}`} alt="" loading="lazy" /> : <span>Sem foto</span>}</div>
            <h2>{p.nome}</h2>
            <strong className="preco">{emReais(p.centavos)}</strong>
            <div className="botoes"><Formulario perfume={p} /><Excluir id={p.id} nome={p.nome} acao={excluirPerfume} /></div>
          </li>
        ))}</ul>}
    </>
  );
}
