import { paraCampo } from '../dominio/dinheiro.ts';
import { Campo } from './Campo.tsx';

export const CampoValor = ({ rotulo = 'Valor (R$)', name = 'valor', centavos }: { rotulo?: string; name?: string; centavos?: number }) => (
  <Campo rotulo={rotulo} name={name} inputMode="decimal" placeholder="0,00" defaultValue={centavos === undefined ? '' : paraCampo(centavos)} />
);
