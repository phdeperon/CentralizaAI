'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { Grafo as Dados } from '../dominio/grafo.ts';
import { BotaoAmpliar } from './Espaco.tsx';

type Vista = { x: number; y: number; zoom: number };
const limitar = (z: number) => Math.min(4, Math.max(0.15, z));

export function Grafo({ pontos, linhas }: Dados) {
  const tela = useRef<SVGSVGElement>(null);
  const arraste = useRef<{ x: number; y: number; moveu: boolean } | null>(null);
  const mexeu = useRef(false);
  const [vista, setVista] = useState<Vista>({ x: 400, y: 300, zoom: 1 });
  const [foco, setFoco] = useState<number | null>(null);

  const enquadrar = () => {
    const { width, height } = tela.current!.getBoundingClientRect();
    const xs = pontos.map((p) => p.x);
    const ys = pontos.map((p) => p.y);
    const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const zoom = limitar(Math.min(1.4, width / (x2 - x1 + 170), height / (y2 - y1 + 110)));
    setVista({ zoom, x: width / 2 - ((x1 + x2) / 2) * zoom, y: height / 2 - ((y1 + y2) / 2) * zoom });
  };
  const aproximar = (fator: number, px?: number, py?: number) => {
    const { width, height } = tela.current!.getBoundingClientRect();
    const [cx, cy] = [px ?? width / 2, py ?? height / 2];
    mexeu.current = true;
    setVista((v) => {
      const zoom = limitar(v.zoom * fator);
      return { zoom, x: cx - ((cx - v.x) / v.zoom) * zoom, y: cy - ((cy - v.y) / v.zoom) * zoom };
    });
  };

  useLayoutEffect(() => {
    if (!pontos.length) return;
    const observador = new ResizeObserver(() => { if (!mexeu.current) enquadrar(); });
    observador.observe(tela.current!);
    return () => observador.disconnect();
  }, [pontos]);

  useEffect(() => {
    const svg = tela.current;
    if (!svg) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      aproximar(Math.exp(-e.deltaY * 0.0015), e.clientX - r.x, e.clientY - r.y);
    };
    svg.addEventListener('wheel', roda, { passive: false });
    return () => svg.removeEventListener('wheel', roda);
  }, []);

  const mover = (e: PointerEvent) => {
    const a = arraste.current;
    if (!a) return;
    const [dx, dy] = [e.clientX - a.x, e.clientY - a.y];
    if (!a.moveu && Math.hypot(dx, dy) < 5) return;
    if (!a.moveu) tela.current!.setPointerCapture(e.pointerId);
    arraste.current = { x: e.clientX, y: e.clientY, moveu: true };
    mexeu.current = true;
    setVista((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };

  const vizinhos = foco === null ? null : new Set([foco, ...linhas.filter((l) => l.includes(foco)).flat()]);

  return (
    <>
      <header className="cabecalho"><h2>Grafo</h2><div className="botoes"><BotaoAmpliar /></div></header>
      {pontos.length === 0 ? <p className="grafo-vazio">Crie a primeira anotação para começar. Cada uma vira um ponto aqui, e os links [[entre elas]] viram linhas.</p> : (
        <div className="grafo">
          <svg ref={tela} role="group" aria-label={`${pontos.length} anotações e ${linhas.length} ligações`}
            onPointerDown={(e) => { if (e.button === 0) arraste.current = { x: e.clientX, y: e.clientY, moveu: false }; }}
            onPointerMove={mover} onPointerLeave={() => { if (!arraste.current?.moveu) arraste.current = null; }}
            onPointerUp={() => { const a = arraste.current; setTimeout(() => { if (arraste.current === a) arraste.current = null; }); }}
            onPointerCancel={() => { arraste.current = null; }}
            onClickCapture={(e) => { if (arraste.current?.moveu) { e.preventDefault(); e.stopPropagation(); } }}
            onDragStart={(e) => e.preventDefault()}>
            <g transform={`translate(${vista.x} ${vista.y}) scale(${vista.zoom})`}>
              {linhas.map(([a, b]) => (
                <line key={`${a}-${b}`} x1={pontos[a].x} y1={pontos[a].y} x2={pontos[b].x} y2={pontos[b].y} className={foco === a || foco === b ? 'acesa' : undefined} />
              ))}
              {pontos.map((p, i) => {
                const raio = 5 + Math.min(8, Math.sqrt(p.ligacoes) * 2.2);
                const titulo = p.titulo.length > 28 ? `${p.titulo.slice(0, 27)}…` : p.titulo;
                const desenho = <><title>{p.caminho ? p.titulo : `${p.titulo} (ainda não existe)`}</title><circle cx={p.x} cy={p.y} r={raio} /><text x={p.x} y={p.y + raio + 14}>{titulo}</text></>;
                const comum = { className: `ponto ${p.caminho ? '' : 'inexistente'} ${vizinhos && !vizinhos.has(i) ? 'apagado' : ''}`, onPointerEnter: () => setFoco(i), onPointerLeave: () => setFoco(null) };
                return p.caminho
                  ? <Link key={i} href={`/cerebro?nota=${encodeURIComponent(p.caminho)}`} prefetch={false} onFocus={() => setFoco(i)} onBlur={() => setFoco(null)} {...comum}>{desenho}</Link>
                  : <g key={i} {...comum}>{desenho}</g>;
              })}
            </g>
          </svg>
          <div className="zoom">
            <button type="button" className="botao claro" aria-label="Aproximar" onClick={() => aproximar(1.3)}>+</button>
            <button type="button" className="botao claro" aria-label="Afastar" onClick={() => aproximar(1 / 1.3)}>−</button>
            <button type="button" className="botao claro" onClick={() => { mexeu.current = false; enquadrar(); }}>Ver tudo</button>
          </div>
        </div>
      )}
    </>
  );
}
