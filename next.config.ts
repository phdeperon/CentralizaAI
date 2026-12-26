import type { NextConfig } from 'next';

// Preenchida só por ferramentas/instalador.mjs: gera o servidor completo em uma pasta à parte.
const instalador = process.env.CENTRALIZA_INSTALADOR;

const config: NextConfig = {
  ...(instalador && { output: 'standalone' as const, distDir: instalador }),
  poweredByHeader: false,
  devIndicators: false,
  // Um pouco acima do limite de 10 MB do PDF, por causa do restante do formulário.
  experimental: { serverActions: { bodySizeLimit: '11mb' } },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    }];
  },
};

export default config;
