'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { salvarAnotacao, salvarPapel } from './acoes.ts';
import { BotaoAmpliar, useEspaco } from './Espaco.tsx';
import { Leitura } from './Leitura.tsx';
import { estiloDoPapel, FONTES, type Fonte, type Papel } from './papel.ts';

type Props = { caminho: string; titulo: string; texto: string; versao: number; destinos: Record<string, string | null>; papel: Papel; voltar: string; acoes: ReactNode; rodape: ReactNode };

const contar = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

/** O texto como digitado, só com as linhas de título marcadas. A quebra final mantém a mesma altura do campo. */
const colorir = (texto: string) => `${texto}\n`.split(/^(#{1,6}[^\S\n].*)$/m).map((p, i) => (i % 2 ? <span key={i}>{p}</span> : p));

export function Editor({ caminho, titulo, texto: inicial, versao, destinos, papel: papelInicial, voltar, acoes, rodape }: Props) {
  const [texto, setTexto] = useState(inicial);
  const [lendo, setLendo] = useState(false);
  const [papel, setPapel] = useState(papelInicial);
  const [estado, setEstado] = useState<'salvo' | 'pendente' | 'salvando'>('salvo');
  const [erro, setErro] = useState('');
  const [fechando, setFechando] = useState(false);
  const { ampliado, ampliar } = useEspaco();
  const router = useRouter();
  const area = useRef<HTMLTextAreaElement>(null);
  const papelMudou = useRef(false);
  const m = useRef({ texto: inicial, salvo: inicial, versao, ocupado: false });

  async function salvar() {
    const a = m.current;
    if (a.ocupado) return;
    a.ocupado = true;
    try {
      while (a.texto !== a.salvo) {
        setEstado('salvando');
        const enviado = a.texto;
        const r = await salvarAnotacao(caminho, enviado, a.versao);
        if (r.erro || r.versao === undefined) { setErro(r.erro ?? 'Não foi possível salvar.'); setEstado('pendente'); return; }
        a.versao = r.versao;
        a.salvo = enviado;
        setErro('');
      }
      setEstado('salvo');
    } catch {
      setErro('Sem resposta do app. O texto continua aqui, mas ainda não foi salvo.');
      setEstado('pendente');
    } finally {
      a.ocupado = false;
    }
  }

  /** Só sai da folha depois de salvar. Se falhar, o texto continua na tela. */
  async function fechar() {
    const a = m.current;
    setFechando(true);
    while (a.ocupado) await new Promise((r) => setTimeout(r, 50));
    await salvar();
    if (a.texto === a.salvo) { ampliar(false); router.push(voltar); } else setFechando(false);
  }

  useEffect(() => {
    if (texto === m.current.salvo) return;
    const t = setTimeout(salvar, 700);
    return () => clearTimeout(t);
  }, [texto]);

  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => { if (m.current.texto !== m.current.salvo) e.preventDefault(); };
    addEventListener('beforeunload', avisar);
    return () => { removeEventListener('beforeunload', avisar); void salvar(); };
  }, []);

  useEffect(() => {
    if (!papelMudou.current) return;
    const t = setTimeout(() => { salvarPapel(`${papel.fonte}:${papel.tamanho}`).catch(() => setErro('A fonte escolhida não foi salva.')); }, 400);
    return () => clearTimeout(t);
  }, [papel]);

  useLayoutEffect(() => {
    const ajustar = (escrevendo = false) => {
      const a = area.current;
      if (!a) return;
      const painel = a.closest('.painel')!;
      const rolagem = painel.scrollTop;
      a.style.height = 'auto';
      a.style.height = `${a.scrollHeight}px`;
      // Quem escreve no fim do texto precisa continuar vendo a linha em que está.
      const noFim = escrevendo && document.activeElement === a && !a.value.slice(a.selectionEnd).trim();
      painel.scrollTop = noFim ? painel.scrollHeight : rolagem;
    };
    const reajustar = () => ajustar();
    ajustar(m.current.texto !== m.current.salvo);
    document.fonts.ready.then(reajustar);
    addEventListener('resize', reajustar);
    return () => removeEventListener('resize', reajustar);
  }, [texto, papel, lendo, ampliado]);

  const mudarPapel = (novo: Partial<Papel>) => { papelMudou.current = true; setPapel((p) => ({ ...p, ...novo })); };

  const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0;

  return (
    <>
      <header className="cabecalho">
        <h2>{titulo}</h2>
        <span className="estado" role="status">{estado === 'salvo' ? 'Salvo' : estado === 'salvando' ? 'Salvando' : 'Não salvo'}</span>
        <div className="botoes">
          <BotaoAmpliar />
          <button type="button" className="botao claro" disabled={fechando} onClick={() => void fechar()}><Icone nome="fechar" />Fechar</button>
        </div>
      </header>
      <div className="ferramentas">
        <div className="alternar" role="group" aria-label="Modo">
          <button type="button" aria-pressed={!lendo} onClick={() => setLendo(false)}>Escrever</button>
          <button type="button" aria-pressed={lendo} onClick={() => { setLendo(true); void salvar(); }}>Ler</button>
        </div>
        <label>Fonte
          <select value={papel.fonte} onChange={(e) => mudarPapel({ fonte: e.target.value as Fonte })}>
            {Object.entries(FONTES).map(([id, f]) => <option key={id} value={id}>{f.nome}</option>)}
          </select>
        </label>
        <label>Tamanho
          <input type="range" min={16} max={28} value={papel.tamanho} onChange={(e) => mudarPapel({ tamanho: Number(e.target.value) })} />
          <span>{papel.tamanho} px</span>
        </label>
        <div className="botoes">{acoes}</div>
      </div>
      {erro && <p className="erro" role="alert">{erro} <button type="button" className="botao texto" onClick={() => void salvar()}>Tentar de novo</button> <button type="button" className="botao perigo" onClick={() => router.push(voltar)}>Fechar sem salvar</button></p>}
      <div className="papel" style={estiloDoPapel(papel) as CSSProperties} onClick={(e) => { if (e.target === e.currentTarget) area.current?.focus(); }}>
        {lendo
          ? <article><Leitura texto={texto} destinos={destinos} /></article>
          : <div className="escrita"><div className="copia" aria-hidden="true">{colorir(texto)}</div><textarea ref={area} autoFocus={!inicial} aria-label={`Texto de ${titulo}`} value={texto} spellCheck lang="pt-BR"
              placeholder="Escreva aqui. Use #tags e [[nome da anotação]] para ligar uma à outra."
              onChange={(e) => { m.current.texto = e.target.value; setTexto(e.target.value); if (e.target.value !== m.current.salvo) setEstado('pendente'); }} /></div>}
      </div>
      <footer>{rodape}<span>{contar(palavras, 'palavra', 'palavras')}, {contar(texto.length, 'caractere', 'caracteres')}</span></footer>
    </>
  );
}
