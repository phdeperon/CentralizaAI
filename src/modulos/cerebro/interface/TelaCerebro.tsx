import Form from 'next/form';
import Link from 'next/link';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { lerPreferencia } from '../../../compartilhado/infraestrutura/preferencias.ts';
import { Campo } from '../../../compartilhado/interface/Campo.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { cerebro } from '../composicao.ts';
import { criarAnotacao, criarPasta, excluirAnotacao, renomearAnotacao } from './acoes.ts';
import { Arvore } from './Arvore.tsx';
import { Editor } from './Editor.tsx';
import { Espaco } from './Espaco.tsx';
import { Grafo } from './Grafo.tsx';
import { lerPapel } from './papel.ts';

export type ParametrosDoCerebro = { nota?: string; busca?: string; tag?: string; nova?: string };

const Pastas = ({ pastas, atual, rotulo = 'Pasta', vazio = 'Sem pasta' }: { pastas: string[]; atual?: string; rotulo?: string; vazio?: string }) => (
  <label className="campo">{rotulo}
    <select name="pasta" defaultValue={atual ?? ''}><option value="">{vazio}</option>{pastas.map((p) => <option key={p}>{p}</option>)}</select>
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

export function TelaCerebro({ nota, busca = '', tag, nova }: ParametrosDoCerebro) {
  const pastas = cerebro.pastas();
  const tags = cerebro.tags();
  const filtrando = Boolean(busca || tag);
  const aberta = abrir(nota);
  const endereco = (caminho?: string, filtros: { busca?: string; tag?: string } = { busca, tag }) => {
    const p = new URLSearchParams(Object.entries({ ...filtros, nota: caminho }).filter((e): e is [string, string] => Boolean(e[1])));
    return p.size ? `/cerebro?${p}` : '/cerebro';
  };
  const folhas = cerebro.listar({ texto: busca, tag: tag || undefined })
    .map(({ caminho, titulo, pasta, versao }) => ({ caminho, titulo, pasta, versao, href: endereco(caminho) }));

  const lateral = (
    <aside className="lateral" aria-label="Pastas e anotações">
      <h1>Meu Segundo Cérebro</h1>
      <Form action="/cerebro" className="busca" role="search" key={`${busca}|${tag}`}>
        <input type="search" name="busca" aria-label="Buscar em títulos e textos" placeholder="Buscar" defaultValue={busca} />
        {tag && <input type="hidden" name="tag" value={tag} />}
        {aberta && <input type="hidden" name="nota" value={aberta.caminho} />}
        <button className="botao icone-so" aria-label="Buscar" title="Buscar"><Icone nome="buscar" /></button>
      </Form>
      {filtrando && <p className="filtro">{[busca && `“${busca}”`, tag && `#${tag}`].filter(Boolean).join(' em ')} <Link href={endereco(aberta?.caminho, {})}>Limpar</Link></p>}
      <Arvore pastas={pastas} folhas={folhas} atual={aberta?.caminho} filtrando={filtrando} acoes={
        <>
          <Dialogo rotulo="Nova anotação" titulo="Nova anotação" acao={criarAnotacao} confirmar="Criar" estilo="principal" icone="novaNota">
            <Campo rotulo="Nome" name="nome" maxLength={100} /><Pastas key={aberta?.pasta} pastas={pastas} atual={aberta?.pasta} />
          </Dialogo>
          <Dialogo rotulo="Nova pasta" titulo="Nova pasta" acao={criarPasta} confirmar="Criar" icone="novaPasta">
            <Campo rotulo="Nome" name="nome" maxLength={100} /><Pastas rotulo="Dentro de" vazio="Nenhuma pasta" pastas={pastas} />
          </Dialogo>
          <Link className="botao icone-so" href={endereco()} aria-label="Ver o grafo" title="Ver o grafo" aria-current={aberta ? undefined : 'page'}><Icone nome="grafo" /></Link>
        </>
      } />
      {tags.length > 0 && (
        <details className="tags" open={Boolean(tag)}>
          <summary>Tags</summary>
          <p>{tags.map((t) => <Link key={t} href={endereco(aberta?.caminho, { busca, tag: t === tag ? undefined : t })} aria-current={t === tag ? 'true' : undefined}>#{t}</Link>)}</p>
        </details>
      )}
    </aside>
  );

  return (
    <Espaco nota={aberta?.caminho} nova={Boolean(aberta && nova)} arvore={lateral}>
      {nota && !aberta && <p className="erro aviso" role="alert">Esta anotação não foi encontrada.</p>}
      {aberta ? (
        <Editor key={aberta.caminho} caminho={aberta.caminho} titulo={aberta.titulo} texto={aberta.texto} versao={aberta.versao} destinos={aberta.destinos}
          papel={lerPapel(lerPreferencia('papel'))} voltar={endereco()}
          acoes={
            <>
              <Dialogo rotulo="Renomear ou mover" titulo="Renomear ou mover" acao={renomearAnotacao} estilo="texto">
                <input type="hidden" name="caminho" defaultValue={aberta.caminho} />
                <Campo rotulo="Nome" name="nome" maxLength={100} defaultValue={aberta.titulo} /><Pastas pastas={pastas} atual={aberta.pasta} />
                <p>Os links das outras anotações acompanham o novo nome.</p>
              </Dialogo>
              <Dialogo rotulo="Excluir" titulo={`Excluir “${aberta.titulo}”?`} acao={excluirAnotacao} confirmar="Excluir" estilo="perigo">
                <input type="hidden" name="caminho" defaultValue={aberta.caminho} /><p>O arquivo sai do app e fica guardado na pasta .lixeira, junto das anotações.</p>
              </Dialogo>
            </>
          }
          rodape={
            <span>Apontam para esta: {aberta.apontamPara.length === 0 ? 'nenhuma' : aberta.apontamPara.map((a, i) => <span key={a.caminho}>{i > 0 && ', '}<Link href={endereco(a.caminho)}>{a.titulo}</Link></span>)}</span>
          } />
      ) : <Grafo {...cerebro.grafo()} />}
    </Espaco>
  );
}
