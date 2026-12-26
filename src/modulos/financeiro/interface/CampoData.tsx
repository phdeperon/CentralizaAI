'use client';
import { useId, useRef, useState, type ChangeEvent } from 'react';
import { comBarras, deBrasileiro, emBrasileiro, paraData, type Data } from '../../../compartilhado/dominio/datas.ts';
import { Icone } from '../../../compartilhado/interface/Icone.tsx';
import { Calendario } from './Calendario.tsx';

type Props = { rotulo: string; name: string; defaultValue?: Data; max?: Data };

/** Data digitada em DD/MM/AAAA ou escolhida no calendário. O formulário recebe AAAA-MM-DD. */
export function CampoData({ rotulo, name, defaultValue = '', max }: Props) {
  const id = useId();
  const visivel = useRef<HTMLInputElement>(null);
  const enviado = useRef<HTMLInputElement>(null);
  const [aberto, setAberto] = useState<Data | '' | null>(null);

  const mudar = (e: ChangeEvent<HTMLInputElement>) => {
    const campo = e.currentTarget;
    const apagando = (e.nativeEvent as InputEvent).inputType?.startsWith('delete');
    if (!apagando && campo.selectionStart === campo.value.length) campo.value = comBarras(campo.value);
    const data = deBrasileiro(campo.value);
    enviado.current!.value = data;
    campo.setCustomValidity(!campo.value || (data && !(max && data > max)) ? '' : data && max ? `Use uma data até ${emBrasileiro(max)}.` : 'Informe uma data válida, como 25/12/2026.');
  };
  // Passa pelo mesmo caminho da digitação, para o formulário perceber a mudança.
  const escolher = (data: Data) => {
    const campo = visivel.current!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, emBrasileiro(data));
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="com-calendario">
        <input id={id} ref={visivel} required inputMode="numeric" autoComplete="off" maxLength={10} placeholder="dd/mm/aaaa" defaultValue={defaultValue && emBrasileiro(defaultValue)} onChange={mudar} />
        <button type="button" aria-label={`Abrir calendário: ${rotulo}`} title="Abrir calendário" aria-haspopup="dialog" onClick={() => setAberto(enviado.current!.value)}><Icone nome="calendario" /></button>
      </div>
      {/* Campo de texto oculto, e não type="hidden", para voltar ao valor inicial quando o formulário é limpo. */}
      <input ref={enviado} type="text" hidden name={name} defaultValue={defaultValue} />
      {aberto !== null && <Calendario unico rotulo={rotulo} periodo={{ de: aberto, ate: aberto }} hoje={paraData(new Date())} max={max} aplicar={(p) => escolher(p.de)} fechar={() => setAberto(null)} />}
    </div>
  );
}
