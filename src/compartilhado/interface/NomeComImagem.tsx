'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { REMOVER, type Sugestao } from '../dominio/imagem.ts';
import type { Resposta } from './acao.ts';
import { Campo } from './Campo.tsx';

const PAUSA = 700;
const LADO = 640;

type Props = {
  nome?: string;
  /** Referência da imagem já gravada. */
  imagem?: string | null;
  /** "foto" ou "logo", para os textos da tela. */
  oQue: string;
  fonte: string;
  exemplo: string;
  buscar: (nome: string) => Promise<Resposta & { sugestoes?: Sugestao[] }>;
};

/** Diminui a imagem no próprio navegador, para uma foto de celular não pesar no banco. */
async function reduzir(arquivo: File): Promise<string> {
  const original = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO / Math.max(original.width, original.height));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(original.width * escala));
  tela.height = Math.max(1, Math.round(original.height * escala));
  tela.getContext('2d')!.drawImage(original, 0, 0, tela.width, tela.height);
  original.close();
  return tela.toDataURL('image/webp', 0.86);
}

/** Campo de nome que procura a imagem sozinho quando a pessoa para de digitar. Ela confere, troca ou envia a sua. */
export function NomeComImagem({ nome = '', imagem = null, oQue, fonte, exemplo, buscar }: Props) {
  // Vazio: nada mudou. `remover` ou a imagem nova: é o que será gravado.
  const [valor, setValor] = useState('');
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [aviso, setAviso] = useState('');
  const [buscando, setBuscando] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Só a resposta do último pedido vale. */
  const pedido = useRef(0);
  /** Depois que a pessoa escolhe, a busca automática não troca mais a imagem. */
  const escolhida = useRef(Boolean(imagem));

  const parar = () => { clearTimeout(relogio.current); pedido.current++; setBuscando(false); };

  useEffect(() => {
    const formulario = caixa.current!.closest('form')!;
    const limpar = () => { parar(); setValor(''); setSugestoes([]); setAviso(''); escolhida.current = Boolean(imagem); };
    formulario.addEventListener('reset', limpar);
    return () => formulario.removeEventListener('reset', limpar);
  }, [imagem]);
  useEffect(() => () => clearTimeout(relogio.current), []);

  async function procurar(texto: string) {
    parar();
    const este = pedido.current;
    setBuscando(true);
    setAviso('');
    const r = await buscar(texto).catch(() => ({ erro: 'Sem resposta do app. Confira se ele está aberto e tente de novo.', sugestoes: undefined }));
    if (este !== pedido.current) return;
    setBuscando(false);
    const achadas = r.sugestoes ?? [];
    setSugestoes(achadas);
    if (!escolhida.current) setValor(achadas[0]?.imagem ?? '');
    setAviso(r.erro ?? (achadas.length ? `Confira se é a certa${achadas.length > 1 ? ' ou escolha outra' : ''}.` : `Nenhuma imagem encontrada para “${texto}”. Escreva o nome mais completo ou envie uma do computador.`));
  }

  const digitar = (e: ChangeEvent<HTMLInputElement>) => {
    const texto = e.target.value.trim();
    if (escolhida.current) return;
    parar();
    if (texto.length >= 3) relogio.current = setTimeout(() => procurar(texto), PAUSA);
    else { setSugestoes([]); setValor(''); setAviso(''); }
  };
  const pedirBusca = () => {
    const texto = caixa.current!.querySelector<HTMLInputElement>('input[name="nome"]')!.value.trim();
    if (texto.length < 2) return setAviso('Escreva o nome antes de buscar.');
    escolhida.current = false;
    procurar(texto);
  };
  const escolher = (nova: string) => { escolhida.current = true; setValor(nova); };
  async function enviar(e: ChangeEvent<HTMLInputElement>) {
    const foto = e.target.files?.[0];
    e.target.value = '';
    if (!foto) return;
    parar();
    try {
      escolher(await reduzir(foto));
      setAviso('');
    } catch {
      setAviso('Este arquivo não abriu como imagem. Use JPG, PNG ou WebP.');
    }
  }

  const mostrada = valor === REMOVER ? '' : valor || (imagem ? `/imagens/${imagem}` : '');
  return (
    <div className="nome-com-imagem" ref={caixa}>
      <Campo rotulo="Nome" name="nome" defaultValue={nome} placeholder={exemplo} onChange={digitar} />
      <div className="escolha-de-imagem">
        <div className="miniatura" data-buscando={buscando || undefined}>{mostrada ? <img src={mostrada} alt={`Prévia: ${oQue}`} /> : <span>Sem {oQue}</span>}</div>
        <div>
          <p role="status">{buscando ? 'Buscando a imagem' : aviso}</p>
          <div className="botoes">
            <button type="button" className="botao texto" disabled={buscando} onClick={pedirBusca}>Buscar pelo nome</button>
            <button type="button" className="botao texto" onClick={() => arquivo.current?.click()}>Enviar do computador</button>
            {mostrada && <button type="button" className="botao texto" onClick={() => { parar(); escolher(imagem ? REMOVER : ''); }}>Remover {oQue}</button>}
          </div>
          <input ref={arquivo} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label={`Enviar ${oQue}`} onChange={enviar} />
        </div>
      </div>
      {sugestoes.length > 1 && <div className="sugestoes" role="group" aria-label="Imagens encontradas">{sugestoes.map((s, i) => (
        <button key={i} type="button" aria-pressed={s.imagem === valor} title={s.nome} aria-label={s.nome} onClick={() => escolher(s.imagem)}><img src={s.imagem} alt="" /></button>
      ))}</div>}
      <p className="nota">Para buscar, o app envia só o nome digitado {fonte}.</p>
      <input type="hidden" name="imagem" value={valor} />
    </div>
  );
}
