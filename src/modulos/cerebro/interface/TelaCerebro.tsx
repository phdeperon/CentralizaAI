import Link from 'next/link';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { lerPreferencia } from '../../../compartilhado/infraestrutura/preferencias.ts';
import { Campo } from '../../../compartilhado/interface/Campo.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { cerebro } from '../composicao.ts';
import { resumo } from '../dominio/anotacao.ts';
import { criarAnotacao, criarPasta, excluirAnotacao, excluirPasta, renomearAnotacao } from './acoes.ts';
import { Editor } from './Editor.tsx';
import { lerPapel } from './papel.ts';

export type ParametrosDoCerebro = { nota?: string; busca?: string; pasta?: string; tag?: string };

const Pastas = ({ pastas, atual }: { pastas: string[]; atual?: string }) => (
  <label className="campo">Pasta
    <select name="pasta" defaultValue={atual ?? ''}><option value="">Sem pasta</option>{pastas.map((p) => <option key={p}>{p}</option>)}</select>
  </label>
);

function abrir(caminho?: string) {
  if (!caminho) return undefined;
  try {
    return cerebro.abrir(caminho);
  } catch (erro) {
    if (erro instanceof ErroDeValidacao) return undefined;
    throw erro;
  }
}

export function TelaCerebro({ nota, busca = '', pasta, tag }: ParametrosDoCerebro) {
  const pastas = cerebro.pastas();
  const tags = cerebro.tags();
  const itens = cerebro.listar({ texto: busca, pasta: pasta || undefined, tag: tag || undefined });
  const aberta = abrir(nota);
  const filtrando = Boolean(busca || pasta || tag);
  const link = (caminho: string) =>
    `/cerebro?${new URLSearchParams({ ...(busca && { busca }), ...(pasta && { pasta }), ...(tag && { tag }), nota: caminho })}`;

  return (
    <div className={`cerebro ${nota ? 'com-nota' : ''}`}>
      <header className="topo">
        <h1>Meu Segundo Cérebro</h1>
        <div className="botoes">
          <Dialogo rotulo="Nova pasta" titulo="Nova pasta" acao={criarPasta} confirmar="Criar"><Campo rotulo="Nome" name="nome" maxLength={100} /></Dialogo>
          <Dialogo rotulo="Nova anotação" titulo="Nova anotação" acao={criarAnotacao} confirmar="Criar" estilo="principal">
            <Campo rotulo="Nome" name="nome" maxLength={100} /><Pastas key={pasta} pastas={pastas} atual={pasta} />
          </Dialogo>
        </div>
      </header>
      <div className="colunas">
        <section className="lista" aria-label="Anotações">
          <form className="busca" key={`${busca}|${pasta}|${tag}`}>
            <label className="campo">Buscar em títulos e textos<input type="search" name="busca" defaultValue={busca} /></label>
            <div className="par">
              <label className="campo">Pasta<select name="pasta" defaultValue={pasta ?? ''}><option value="">Todas</option>{pastas.map((p) => <option key={p}>{p}</option>)}</select></label>
              <label className="campo">Tag<select name="tag" defaultValue={tag ?? ''}><option value="">Todas</option>{tags.map((t) => <option key={t} value={t}>#{t}</option>)}</select></label>
            </div>
            <div className="botoes"><button className="botao secundario">Buscar</button>{filtrando && <Link className="botao texto" href="/cerebro">Limpar</Link>}</div>
          </form>
          {pasta && pastas.includes(pasta) && (
            <Dialogo rotulo="Excluir pasta" titulo={`Excluir a pasta “${pasta}”?`} acao={excluirPasta} confirmar="Excluir" estilo="perigo">
              <input type="hidden" name="pasta" defaultValue={pasta} /><p>Só é possível excluir uma pasta vazia.</p>
            </Dialogo>
          )}
          {itens.map((a) => (
            <Link key={a.caminho} href={link(a.caminho)} className="cartao" aria-current={a.caminho === nota ? 'true' : undefined}>
              <strong>{a.titulo}</strong>
              <span>{resumo(a.texto) || 'Sem texto'}</span>
              <small>{[a.pasta, ...a.tags.map((t) => `#${t}`)].filter(Boolean).join('  ')}</small>
            </Link>
          ))}
          {itens.length === 0 && <p className="nota">{filtrando ? 'Nenhuma anotação encontrada.' : 'Nenhuma anotação ainda.'}</p>}
        </section>
        <section className="folha" aria-label="Anotação aberta">
          {aberta ? (
            <>
              <Link className="voltar" href="/cerebro">Voltar para a lista</Link>
              <div className="topo menor">
                <h2>{aberta.titulo}</h2>
                <div className="botoes" key={aberta.caminho}>
                  <Dialogo rotulo="Renomear ou mover" titulo="Renomear ou mover" acao={renomearAnotacao} estilo="texto">
                    <input type="hidden" name="caminho" defaultValue={aberta.caminho} />
                    <Campo rotulo="Nome" name="nome" maxLength={100} defaultValue={aberta.titulo} /><Pastas pastas={pastas} atual={aberta.pasta} />
                    <p>Os links das outras anotações acompanham o novo nome.</p>
                  </Dialogo>
                  <Dialogo rotulo="Excluir" titulo={`Excluir “${aberta.titulo}”?`} acao={excluirAnotacao} confirmar="Excluir" estilo="perigo">
                    <input type="hidden" name="caminho" defaultValue={aberta.caminho} /><p>O arquivo sai do app e fica guardado na pasta .lixeira, junto das anotações.</p>
                  </Dialogo>
                </div>
              </div>
              <Editor key={aberta.caminho} caminho={aberta.caminho} titulo={aberta.titulo} texto={aberta.texto} versao={aberta.versao} destinos={aberta.destinos} papel={lerPapel(lerPreferencia('papel'))} />
              <p className="ligacoes"><strong>Apontam para esta:</strong>{' '}
                {aberta.apontamPara.length === 0 ? 'nenhuma anotação ainda' : aberta.apontamPara.map((a, i) => <span key={a.caminho}>{i > 0 && ', '}<Link href={link(a.caminho)}>{a.titulo}</Link></span>)}
              </p>
              <p className="nota">{aberta.caminho}</p>
            </>
          ) : (
            <div className="papel vazio-papel"><p>{nota ? 'Esta anotação não foi encontrada.' : itens.length ? 'Escolha uma anotação para abrir.' : 'Crie a primeira anotação para começar.'}</p>{nota && <Link href="/cerebro">Voltar para a lista</Link>}</div>
          )}
        </section>
      </div>
    </div>
  );
}
