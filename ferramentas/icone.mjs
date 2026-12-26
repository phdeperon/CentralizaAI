// Desenha o ícone do programa: o mesmo sol da marca que aparece no topo das telas.
import fs from 'node:fs';
import zlib from 'node:zlib';

const LADO = 512;
const CORES = [[0, [205, 235, 255]], [0.45, [255, 203, 112]], [0.8, [255, 107, 0]], [1, [255, 107, 0]]];

function cor(t) {
  const i = Math.max(1, CORES.findIndex(([p]) => p >= t));
  const [[p0, a], [p1, b]] = [CORES[i - 1], CORES[i]];
  const f = Math.min(1, Math.max(0, (t - p0) / (p1 - p0)));
  return a.map((v, k) => Math.round(v + (b[k] - v) * f));
}

const bloco = (tipo, dados) => {
  const corpo = Buffer.concat([Buffer.from(tipo), dados]);
  const saida = Buffer.alloc(corpo.length + 8);
  saida.writeUInt32BE(dados.length);
  corpo.copy(saida, 4);
  saida.writeUInt32BE(zlib.crc32(corpo), corpo.length + 4);
  return saida;
};

const angulo = (160 * Math.PI) / 180;
const raio = LADO / 2 - 8;
const pontos = Buffer.alloc((LADO * 4 + 1) * LADO);
for (let y = 0; y < LADO; y++) {
  for (let x = 0; x < LADO; x++) {
    const [dx, dy] = [x + 0.5 - LADO / 2, y + 0.5 - LADO / 2];
    const borda = Math.min(1, Math.max(0, raio - Math.hypot(dx, dy) + 0.5));
    const comprimento = 2 * raio * (Math.abs(Math.sin(angulo)) + Math.abs(Math.cos(angulo)));
    const t = 0.5 + (dx * Math.sin(angulo) - dy * Math.cos(angulo)) / comprimento;
    pontos.set([...cor(Math.min(1, Math.max(0, t))), Math.round(borda * 255)], y * (LADO * 4 + 1) + 1 + x * 4);
  }
}
const cabecalho = Buffer.alloc(13);
cabecalho.writeUInt32BE(LADO, 0);
cabecalho.writeUInt32BE(LADO, 4);
cabecalho.set([8, 6, 0, 0, 0], 8);
fs.writeFileSync('desktop/icone.png', Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', cabecalho), bloco('IDAT', zlib.deflateSync(pontos, { level: 9 })), bloco('IEND', Buffer.alloc(0)),
]));
