// Ponto de entrada. O dotenv precisa ser o primeiro import (regra do CLAUDE.md).
import 'dotenv/config';
import { loadConfig } from './config/env.js';
import { createLogger } from './logger/index.js';
import { startConnection } from './whatsapp/connection.js';
import { connect, setupDatabase } from './db/client.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  // Logger ainda não existe aqui: falha cedo com mensagem legível.
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
}

const log = createLogger({ level: config.logLevel });

log.info('startup', {
  grupos_monitorados: config.groupIds.length,
  retencao_dias: config.retentionDays,
  max_file_mb: config.maxFileMb,
});

// Banco antes da conexão: se o MongoDB estiver fora, falha cedo e não conecta ao WhatsApp.
let db;
try {
  ({ db } = await connect({ uri: config.mongodbUri, dbName: config.mongodbDb }));
  await setupDatabase(db);
  log.info('mongodb_pronto', { banco: config.mongodbDb });
} catch (err) {
  log.error('mongodb_falhou', { erro: err.message });
  process.exit(1);
}

const monitorados = new Set(config.groupIds);

await startConnection({
  dataDir: config.dataDir,
  logger: log,
  onMessages(_sock, { messages, type }) {
    // Ingestão (gravação em `mensagens`) ainda não implementada.
    // Aqui só contamos, sem ler o texto nem logar conteúdo.
    if (type !== 'notify') return;
    const doGrupo = messages.filter((m) => monitorados.has(m.key?.remoteJid)).length;
    if (doGrupo > 0) log.debug('mensagens_recebidas', { quantidade: doGrupo });
  },
});

// TODO: ingestão em src/ingest/ (gravação em `mensagens` e mídia em `arquivos`).
log.warn('startup_incomplete', { motivo: 'ingestão ainda não implementada' });
