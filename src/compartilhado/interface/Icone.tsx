const TRACOS = {
  inicio: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-6h4v6',
  financeiro: 'M18 7V4H5.5a2 2 0 0 0 0 4H20v12H5.5a2 2 0 0 1-2-2V6M20 12h-4.5a2 2 0 0 0 0 4H20',
  cerebro: 'M7 3h12v18H7zM4 7h5M4 12h5M4 17h5M12.5 8H16M12.5 12H16',
  hub: 'M4 4h7v7H4zM13.5 4h7v7h-7zM4 13.5h7v7H4zM13.5 13.5h7v7h-7z',
  sair: 'M14 4H5v16h9M10 12h10M16.5 8.5 20 12l-3.5 3.5',
  ampliar: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',
  reduzir: 'M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7',
  novaNota: 'M14 3H5v18h14V8zM14 3v5h5M12 11v6M9 14h6',
  novaPasta: 'M3 19V5h6l2 3h10v11zM12 11v5M9.5 13.5h5',
  ordenar: 'M8 20V4M4.5 7.5 8 4l3.5 3.5M16 4v16M12.5 16.5 16 20l3.5-3.5',
  grafo: 'M6.5 8.5 10 16M8.5 6.5 16 8M17 10l-4 6.5M6 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M11.5 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  buscar: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20',
  paraBaixo: 'M12 5v14M6.5 13.5 12 19l5.5-5.5',
  paraCima: 'M12 19V5M6.5 10.5 12 5l5.5 5.5',
  calendario: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4',
  seta: 'M9 6l6 6-6 6',
  sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  lua: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  fechar: 'M6 6l12 12M18 6 6 18',
};
export type NomeDoIcone = keyof typeof TRACOS;

/** Sempre acompanhado de texto, por isso fica fora da leitura de tela. */
export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACOS[nome]} />
    </svg>
  );
}
