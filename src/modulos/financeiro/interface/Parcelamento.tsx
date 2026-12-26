'use client';
import { useEffect, useRef, useState } from 'react';
import { dataValida, emBrasileiro } from '../../../compartilhado/dominio/datas.ts';
import { emReais, lerReais } from '../../../compartilhado/dominio/dinheiro.ts';
import { ErroDeValidacao } from '../../../compartilhado/dominio/erros.ts';
import { Campo } from '../../../compartilhado/interface/Campo.tsx';
import { CampoData } from './CampoData.tsx';
import { dividirEmParcelas, MAXIMO_DE_PARCELAS, type Parcela } from '../dominio/parcelas.ts';

const INICIO = { valor: '', vencimento: '', quantidade: 1 };

function calcular({ valor, vencimento, quantidade }: typeof INICIO): { parcelas?: Parcela[]; aviso?: string } {
  if (!valor.trim()) return { aviso: 'Preencha o valor total para ver as parcelas.' };
  if (!dataValida(vencimento)) return { aviso: 'Preencha o primeiro vencimento para ver as parcelas.' };
  try {
    return { parcelas: dividirEmParcelas(lerReais(valor), quantidade, vencimento) };
  } catch (erro) {
    if (erro instanceof ErroDeValidacao) return { aviso: erro.message };
    throw erro;
  }
}

function resumo(parcelas: Parcela[]): string {
  const maior = parcelas[0].centavos;
  const maiores = parcelas.filter((p) => p.centavos === maior).length;
  if (maiores === parcelas.length) return `${maiores}x de ${emReais(maior)}`;
  return `${maiores}x de ${emReais(maior)} e ${parcelas.length - maiores}x de ${emReais(parcelas.at(-1)!.centavos)}`;
}

/** Valor, parcelamento e vencimento de uma conta nova, com as parcelas calculadas na hora. */
export function Parcelamento() {
  const area = useRef<HTMLDivElement>(null);
  const [dados, setDados] = useState(INICIO);
  const parcelado = dados.quantidade > 1;
  const { parcelas, aviso } = parcelado ? calcular(dados) : {};

  const ler = () => {
    const d = new FormData(area.current!.closest('form')!);
    setDados({ valor: String(d.get('valor')), vencimento: String(d.get('vencimento')), quantidade: Number(d.get('parcelas')) });
  };
  useEffect(() => {
    const formulario = area.current!.closest('form')!;
    const limpar = () => setDados(INICIO);
    formulario.addEventListener('reset', limpar);
    return () => formulario.removeEventListener('reset', limpar);
  }, []);

  return (
    <div ref={area} className="parcelamento" onChange={ler}>
      <Campo rotulo={parcelado ? 'Valor total (R$)' : 'Valor (R$)'} name="valor" inputMode="decimal" placeholder="0,00" />
      <CampoData rotulo={parcelado ? 'Primeiro vencimento' : 'Vencimento'} name="vencimento" />
      <label className="campo">Parcelamento
        <select name="parcelas" defaultValue="1">
          <option value="1">Sem parcelamento</option>
          {Array.from({ length: MAXIMO_DE_PARCELAS - 1 }, (_, i) => <option key={i} value={i + 2}>{i + 2}x</option>)}
        </select>
      </label>
      {parcelado && <div className="parcelas">
        <p role="status">{parcelas ? <strong>{resumo(parcelas)}</strong> : aviso}</p>
        {parcelas && <ol tabIndex={0} aria-label="Parcelas">{parcelas.map((p) => (
          <li key={p.numero}><span>{p.numero}ª</span><span>{emBrasileiro(p.vencimento)}</span><strong>{emReais(p.centavos)}</strong></li>
        ))}</ol>}
      </div>}
    </div>
  );
}
