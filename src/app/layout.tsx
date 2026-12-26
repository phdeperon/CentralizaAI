import type { Metadata } from 'next';
import { Hanken_Grotesk, JetBrains_Mono, Kalam, Literata, Zilla_Slab } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// As fontes são baixadas na construção e servidas pelo próprio app.
const texto = Hanken_Grotesk({ subsets: ['latin'], variable: '--texto' });
const titulo = Zilla_Slab({ subsets: ['latin'], weight: '600', variable: '--titulo' });
const manuscrita = Kalam({ subsets: ['latin'], weight: ['400', '700'], variable: '--manuscrita' });
const serifada = Literata({ subsets: ['latin'], variable: '--serifada' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--mono' });

export const metadata: Metadata = { title: 'CentralizaAI', description: 'Anotações e finanças pessoais em um só lugar.' };

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={[texto, titulo, manuscrita, serifada, mono].map((f) => f.variable).join(' ')}>
      <body>{children}</body>
    </html>
  );
}
