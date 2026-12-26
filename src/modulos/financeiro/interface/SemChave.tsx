import { ia } from '../composicao.ts';

export function SemChave() {
  return (
    <div className="vazio">
      <h2>Falta a chave do Gemini</h2>
      <p>Crie uma chave no Google AI Studio, em um projeto com faturamento ativo. Depois, salve só a chave neste arquivo do computador onde o app está:</p>
      <code>{ia.arquivoDaChave()}</code>
      <p>No plano gratuito, o Google pode usar o conteúdo enviado e permitir a leitura por revisores humanos. Por isso, não use uma chave gratuita com seus dados financeiros.</p>
    </div>
  );
}
