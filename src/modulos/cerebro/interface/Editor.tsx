'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { salvarAnotacao, salvarPapel } from './acoes.ts';
import { Leitura } from './Leitura.tsx';
import { estiloDoPapel, FONTES, type Fonte, type Papel } from './papel.ts';

type Props = { caminho: string; titulo: string; texto: string; versao: number; destinos: Record<string, string | null>; papel: Papel };

export function Editor({ caminho, titulo, texto: inicial, versao, destinos, papel: papelInicial }: Props) {
  const [texto, setTexto] = useState(inicial);
  const [lendo, setLendo] = useState(false);
  const [papel, setPapel] = useState(papelInicial);
  const [estado, setEstado] = useState<'salvo' | 'pendente' | 'salvando'>('salvo');
  const [erro, setErro] = useState('');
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
    const ajustar = () => {
      const a = area.current;
      if (!a) return;
      a.style.height = 'auto';
      a.style.height = `${a.scrollHeight}px`;
    };
    ajustar();
    document.fonts.ready.then(ajustar);
    addEventListener('resize', ajustar);
    return () => removeEventListener('resize', ajustar);
  }, [texto, papel, lendo]);

  const mudarPapel = (novo: Partial<Papel>) => { papelMudou.current = true; setPapel((p) => ({ ...p, ...novo })); };

  return (
    <>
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
        <span className="estado" role="status">{estado === 'salvo' ? 'Salvo' : estado === 'salvando' ? 'Salvando' : 'Não salvo'}</span>
      </div>
      {erro && <p className="erro" role="alert">{erro} <button type="button" className="botao texto" onClick={() => void salvar()}>Tentar de novo</button></p>}
      <div className="papel" style={estiloDoPapel(papel) as CSSProperties}>
        {lendo
          ? <article><Leitura texto={texto} destinos={destinos} /></article>
          : <textarea ref={area} aria-label={`Texto de ${titulo}`} value={texto} spellCheck lang="pt-BR"
              placeholder="Escreva aqui. Use #tags e [[nome da anotação]] para ligar uma à outra."
              onChange={(e) => { m.current.texto = e.target.value; setTexto(e.target.value); if (e.target.value !== m.current.salvo) setEstado('pendente'); }} />}
      </div>
    </>
  );
}
