import Image from 'next/image';
import Link from 'next/link';
import { BotaoDeTema } from '../../../compartilhado/interface/BotaoDeTema.tsx';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import type { Tema } from '../../../compartilhado/interface/tema.ts';
import { Caderno, Carteira, Mascote, Panorama } from './Desenhos.tsx';
import telaClara from './inicio-claro.jpg';
import telaEscura from './inicio-escuro.jpg';
import './apresentacao.css';

/** Sem sessão aberta, o Início pede a senha antes de abrir. */
const IrParaInicio = () => <Link href="/inicio" prefetch={false} data-passagem="o Início" className="botao principal">Ir para o Início<Icone nome="seta" /></Link>;

export function TelaApresentacao({ tema }: { tema?: Tema }) {
  return (
    <div className="moldura landing">
      <a className="pular" href="#conteudo-da-pagina">Ir para o conteúdo</a>
      <header className="navbar">
        <span className="marca">CentralizaAI</span>
        <nav aria-label="Nesta página"><a href="#reune">O que reúne</a><a href="#ia">Como a IA ajuda</a><a href="#dados">Seus dados</a></nav>
        <div className="lado"><BotaoDeTema escolhido={tema} /><IrParaInicio /></div>
      </header>
      <main id="conteudo-da-pagina">
        <section className="chamada">
          <span className="etiqueta">Finanças e anotações pessoais</span>
          <h1><span>Suas contas <Carteira /> e suas ideias <Caderno /></span> <span>no mesmo lugar.</span></h1>
          <p>Acompanhe o mês, as contas a pagar e os investimentos ao lado de um caderno de anotações ligadas entre si. Tudo guardado no seu computador.</p>
          <div className="acoes"><IrParaInicio /><a href="#reune" className="botao secundario">Ver o que ele faz</a></div>
          <div className="cena">
            <Panorama />
            <span className="etiqueta esquerda">Lê extrato em PDF</span>
            <span className="etiqueta direita">Anotações em Markdown</span>
            <Mascote />
          </div>
        </section>

        <section className="demonstracao">
          <h2>O mês inteiro em uma tela</h2>
          <p>Esta é a tela de Início, com dados de exemplo.</p>
          <div className="janela">
            <Image src={telaClara} alt="Tela de Início com o saldo da conta, as próximas contas, as últimas anotações e o total investido" className="tela clara" sizes="(max-width: 768px) 760px, 1000px" draggable={false} />
            <Image src={telaEscura} alt="" className="tela escura" sizes="(max-width: 768px) 760px, 1000px" draggable={false} />
          </div>
        </section>

        <section id="reune" className="faixa">
          <h2>O que ele reúne</h2>
          <div className="reunidos">
            <article className="quadro pessego">
              <h3>Meu Financeiro</h3>
              <p>O dinheiro do mês, do que entrou ao que ainda vai vencer.</p>
              <ul>
                <li><strong>Lançamentos</strong> Entradas e saídas, com filtro por data, categoria e tipo.</li>
                <li><strong>Contas a pagar</strong> Vencimentos, atrasos e compras parceladas.</li>
                <li><strong>Minhas assinaturas</strong> Preço, próxima renovação e o custo por mês.</li>
                <li><strong>Investimentos</strong> Quanto você aplicou e quanto vale hoje.</li>
                <li><strong>Relatórios</strong> A comparação entre os meses, por categoria.</li>
              </ul>
            </article>
            <article className="quadro ambar">
              <h3>Meu Hub</h3>
              <p>As anotações ficam em uma folha de caderno, com pastas, etiquetas e um grafo do que se conecta. Os perfumes ficam em uma coleção com foto e preço.</p>
            </article>
            <article className="quadro ceu">
              <h3>Início</h3>
              <p>O saldo da conta, as próximas contas, as últimas anotações e o total investido em uma tela só.</p>
            </article>
          </div>
        </section>

        <section id="ia" className="faixa ajuda">
          <div><h2>Do extrato em PDF aos lançamentos</h2><p>A IA lê e sugere. As contas são feitas pelo próprio sistema.</p></div>
          <ol>
            <li><h3>Você envia o extrato</h3><p>Antes do envio, o app avisa que o PDF vai para o Gemini, do Google, e pede sua autorização.</p></li>
            <li><h3>A IA sugere os lançamentos</h3><p>O sistema confere a soma com os saldos do extrato e aponta o que parece repetido.</p></li>
            <li><h3>Você revisa e salva</h3><p>Nada entra no seu financeiro sem a sua confirmação.</p></li>
          </ol>
        </section>

        <section id="dados" className="faixa">
          <h2>Seus dados ficam no seu computador</h2>
          <dl>
            <div><dt>Anotações</dt><dd>São arquivos Markdown em uma pasta sua. Abrem em qualquer editor de texto, mesmo sem o app.</dd></div>
            <div><dt>Finanças</dt><dd>Ficam em um banco de dados local, e o app só abre com a sua senha.</dd></div>
            <div><dt>O que vai para a IA</dt><dd>O extrato que você autorizar e, nos relatórios, só os totais, quando você pedir a explicação.</dd></div>
          </dl>
        </section>

        <section className="fecho">
          <h2>Veja como está o seu mês</h2>
          <IrParaInicio />
          <span className="letreiro" aria-hidden="true">CentralizaAI</span>
        </section>
      </main>
    </div>
  );
}
