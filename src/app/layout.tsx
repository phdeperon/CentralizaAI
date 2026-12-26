import type { Metadata } from 'next';
import { Instrument_Sans, JetBrains_Mono, Kalam, Libre_Caslon_Condensed, Literata } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Inclinacao } from '../compartilhado/interface/Inclinacao.tsx';
import { Passagem } from '../compartilhado/interface/Passagem.tsx';
import { lerTema } from '../compartilhado/interface/tema.ts';
import './globals.css';

// As fontes são baixadas na construção e servidas pelo próprio app.
const texto = Instrument_Sans({ subsets: ['latin'], variable: '--texto' });
const titulo = Libre_Caslon_Condensed({ subsets: ['latin'], variable: '--titulo' });
const manuscrita = Kalam({ subsets: ['latin'], weight: ['400', '700'], variable: '--manuscrita' });
const serifada = Literata({ subsets: ['latin'], variable: '--serifada' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--mono' });

export const metadata: Metadata = { title: 'CentralizaAI', description: 'Anotações e finanças pessoais em um só lugar.' };

export default async function Raiz({ children }: { children: ReactNode }) {
  const tema = lerTema((await cookies()).get('tema')?.value);
  return (
    <html lang="pt-BR" data-tema={tema} className={[texto, titulo, manuscrita, serifada, mono].map((f) => f.variable).join(' ')}>
      <body>{children}<Inclinacao /><Passagem /></body>
    </html>
  );
}
