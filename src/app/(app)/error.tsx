'use client';

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <div className="vazio" role="alert"><h2>Não foi possível abrir esta página</h2><p>Seus dados continuam guardados no computador.</p>
      <button className="botao principal" onClick={reset}>Tentar de novo</button></div>
  );
}
