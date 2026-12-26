// Abre o app para outros aparelhos da mesma rede. A senha precisa ter sido criada antes neste computador.
import { spawn } from 'node:child_process';

spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '0.0.0.0'], {
  stdio: 'inherit',
  env: { ...process.env, CENTRALIZA_REDE: '1' },
}).on('exit', (codigo) => process.exit(codigo ?? 0));
