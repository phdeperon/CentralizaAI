import os from 'node:os';
import path from 'node:path';

// O banco fica fora do projeto e do OneDrive: sincronizar um SQLite em uso pode corrompê-lo.
export const pastaDeDados = () => process.env.CENTRALIZA_DADOS ?? path.join(os.homedir(), 'CentralizaAI-dados');

export const pastaDeAnotacoes = () => process.env.CENTRALIZA_ANOTACOES ?? path.join(pastaDeDados(), 'anotacoes');
