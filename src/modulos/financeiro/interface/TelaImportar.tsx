import { emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { extratos, financeiro, ia } from '../composicao.ts';
import { Abas } from './Abas.tsx';
import { descartarExtrato } from './acoes.ts';
import { EnviarExtrato } from './EnviarExtrato.tsx';
import { Revisao } from './Revisao.tsx';
import { SemChave } from './SemChave.tsx';

export function TelaImportar() {
  const pendentes = extratos.pendentes();
  const conferidos = extratos.conferidos();
  const categorias = financeiro.sugestoesDeCategoria();
  return (
    <>
      <header className="topo"><div><h1>Importar extrato</h1><p>A IA lê o PDF, e você revisa antes de qualquer valor entrar no saldo.</p></div></header>
      <Abas atual="importar" />
      {ia.configurada() ? <EnviarExtrato /> : <SemChave />}
      {pendentes.map((e) => (
        <section key={e.id} className="extrato">
          <div className="topo menor">
            <div><h2>Revise antes de salvar</h2><p>{e.arquivo}, lido em {emBrasileiro(e.criadoEm)}. {e.propostas.length === 1 ? '1 lançamento espera' : `${e.propostas.length} lançamentos esperam`} sua revisão.</p></div>
            <Dialogo rotulo="Descartar leitura" titulo="Descartar esta leitura?" acao={descartarExtrato} confirmar="Descartar" estilo="perigo">
              <input type="hidden" name="id" defaultValue={e.id} /><p>Os lançamentos ainda não confirmados serão apagados. Os que você já confirmou continuam salvos.</p>
            </Dialogo>
          </div>
          {e.avisos.length > 0 && <ul className="avisos">{e.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
          <Revisao propostas={e.propostas} categorias={categorias} />
        </section>
      ))}
      {conferidos.length > 0 && <section className="extrato">
        <div><h2>Conferência com o banco</h2><p className="nota">Compara os saldos impressos em cada extrato com os lançamentos registrados no mesmo período.</p></div>
        <ul className="conferencias">{conferidos.map((c) => (
          <li key={c.id}>
            <div><strong>{c.arquivo}</strong><span>{emBrasileiro(c.de)} a {emBrasileiro(c.ate)}. O saldo foi de {emReais(c.inicial)} para {emReais(c.final)}.</span></div>
            {c.diferenca === 0 ? <strong>Tudo bate</strong> : <strong className="negativo">{c.diferenca > 0 ? 'Há entradas a menos ou saídas a mais' : 'Há saídas a menos ou entradas a mais'}: {emReais(Math.abs(c.diferenca))}</strong>}
          </li>
        ))}</ul>
      </section>}
    </>
  );
}
