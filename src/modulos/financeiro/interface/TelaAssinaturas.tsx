import { emBrasileiro, paraData, somarDias } from '../../../compartilhado/dominio/datas.ts';
import { emReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { CampoValor } from '../../../compartilhado/interface/CampoValor.tsx';
import { Dialogo } from '../../../compartilhado/interface/Dialogo.tsx';
import { Excluir } from '../../../compartilhado/interface/Excluir.tsx';
import { NomeComImagem } from '../../../compartilhado/interface/NomeComImagem.tsx';
import { financeiro } from '../composicao.ts';
import { DIAS_DE_AVISO } from '../dominio/calculos.ts';
import { Abas } from './Abas.tsx';
import { buscarLogoDaAssinatura, excluirAssinatura, salvarAssinatura } from './acoes.ts';
import { CampoData } from './CampoData.tsx';

type Item = ReturnType<typeof financeiro.consultarAssinaturas>['itens'][number];

function Formulario({ assinatura: a }: { assinatura?: Item }) {
  return (
    <Dialogo rotulo={a ? 'Editar' : 'Nova assinatura'} nome={a && `Editar ${a.nome}`} estilo={a ? 'texto' : 'principal'} titulo={a ? 'Editar assinatura' : 'Nova assinatura'} acao={salvarAssinatura}>
      <input type="hidden" name="id" defaultValue={a?.id} />
      <NomeComImagem nome={a?.nome} imagem={a?.imagem} oQue="logo" exemplo="Nome do serviço" fonte="à App Store, da Apple" buscar={buscarLogoDaAssinatura} />
      <CampoValor rotulo="Preço (R$)" name="preco" centavos={a?.centavos} />
      <fieldset className="opcoes"><legend>Cobrança</legend>
        <label><input type="radio" name="ciclo" value="mensal" defaultChecked={a?.ciclo !== 'anual'} /> Mensal</label>
        <label><input type="radio" name="ciclo" value="anual" defaultChecked={a?.ciclo === 'anual'} /> Anual</label>
      </fieldset>
      <CampoData rotulo="Data de renovação" name="renovacao" defaultValue={a?.proxima} />
    </Dialogo>
  );
}

export function TelaAssinaturas() {
  const { itens, porMes, porAno } = financeiro.consultarAssinaturas();
  const hoje = paraData(new Date());
  const limite = somarDias(hoje, DIAS_DE_AVISO);
  return (
    <>
      <header className="topo">
        <div><h1>Minhas assinaturas</h1><p>{itens.length === 0 ? 'Serviços que se renovam sozinhos' : itens.length === 1 ? '1 assinatura' : `${itens.length} assinaturas`}</p></div>
        <Formulario />
      </header>
      <Abas atual="assinaturas" />
      {itens.length === 0
        ? <div className="vazio"><h2>Nenhuma assinatura cadastrada</h2><p>Escreva o nome do serviço e o app procura o logo. Depois, informe o preço e a data de renovação.</p></div>
        : <>
          <dl className="numeros">
            <div className="maior"><dt>Custo por mês</dt><dd>{emReais(porMes)}</dd></div>
            <div><dt>Custo por ano</dt><dd>{emReais(porAno)}</dd></div>
          </dl>
          <ul className="vitrine">{itens.map((a) => (
            <li key={a.id} className={a.proxima <= limite ? 'logo' : undefined}>
              <div className="foto marca-do-servico">{a.imagem ? <img src={`/imagens/${a.imagem}`} alt="" loading="lazy" /> : <span>Sem logo</span>}</div>
              <h2>{a.nome}</h2>
              <strong className="preco">{emReais(a.centavos)} <small>por {a.ciclo === 'anual' ? 'ano' : 'mês'}</small></strong>
              <p>{a.proxima === hoje ? 'Renova hoje' : `Renova em ${emBrasileiro(a.proxima)}`}</p>
              <div className="botoes"><Formulario assinatura={a} /><Excluir id={a.id} nome={a.nome} acao={excluirAssinatura} /></div>
            </li>
          ))}</ul>
          <p className="nota">Depois de cada renovação, a data avança sozinha. As anuais entram no custo por mês divididas por 12. As assinaturas não são somadas em Contas a pagar nem em Lançamentos.</p>
        </>}
    </>
  );
}
