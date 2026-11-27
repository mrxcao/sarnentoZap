// Lista os grupos em que o número do bot está, com o id de cada um.
// Uso: npm run list-groups
// Na primeira vez, mostra um QR code para logar. Depois, a sessão é reaproveitada.
// Não grava nada no banco e não lê mensagens.

import 'dotenv/config';
import { createLogger } from '../src/logger/index.js';
import { startConnection } from '../src/whatsapp/connection.js';

// Não usa loadConfig: este script existe justamente para descobrir o GROUP_IDS,
// então não pode exigir que ele já esteja preenchido.
const logger = createLogger({ level: 'warn' });
const dataDir = process.env.DATA_DIR || './data';

let done = false;

const conn = await startConnection({
  dataDir,
  logger,
  async onOpen(sock) {
    if (done) return;
    done = true;
    try {
      const groups = await sock.groupFetchAllParticipating();
      const lista = Object.values(groups).sort((a, b) => a.subject.localeCompare(b.subject));

      if (lista.length === 0) {
        process.stdout.write('Nenhum grupo encontrado. Confirme que o número do bot está no grupo.\n');
      } else {
        process.stdout.write(`\n${lista.length} grupo(s) encontrado(s):\n\n`);
        for (const g of lista) {
          process.stdout.write(`${g.subject}\n  ${g.id}\n\n`);
        }
        process.stdout.write('Copie o id do grupo da família para GROUP_IDS no .env.\n');
      }
    } catch (err) {
      process.stderr.write(`Falha ao listar grupos: ${err.message}\n`);
    } finally {
      conn.stop();
      setTimeout(() => process.exit(0), 500);
    }
  },
});
