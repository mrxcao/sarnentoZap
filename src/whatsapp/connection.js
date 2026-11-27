// Conexão com o WhatsApp via Baileys (multi-device).
// - Login por QR code na primeira vez; credenciais ficam em DATA_DIR/whatsapp-auth.
// - Reconexão automática com espera crescente, exceto quando o WhatsApp desconecta
//   o aparelho (loggedOut): nesse caso é preciso logar de novo.

import path from 'node:path';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';

// Logger silencioso para o Baileys: evita que ele grave conteúdo de mensagens.
// Os erros relevantes são registrados pelo nosso próprio logger.
export const silentBaileysLogger = {
  level: 'silent',
  child() {
    return this;
  },
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
};

export function authDirFor(dataDir) {
  return path.resolve(dataDir, 'whatsapp-auth');
}

/**
 * Abre a conexão e mantém a sessão viva.
 * @param {object} opts
 * @param {string} opts.dataDir pasta de dados (DATA_DIR)
 * @param {object} opts.logger logger estruturado do projeto
 * @param {(sock: object) => void} [opts.onOpen] chamado a cada conexão aberta
 * @param {(sock: object, upsert: object) => void} [opts.onMessages] chamado em messages.upsert
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startConnection({ dataDir, logger, onOpen, onMessages }) {
  let stopped = false;
  let sock = null;
  let attempt = 0;

  async function connect() {
    const { state, saveCreds } = await useMultiFileAuthState(authDirFor(dataDir));
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: state,
      logger: silentBaileysLogger,
      printQRInTerminal: false,
      markOnlineOnConnect: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        logger.info('qr_code_gerado', { acao: 'escaneie no WhatsApp > Aparelhos conectados' });
        qrcode.generate(qr, { small: true });
      }

      if (connection === 'open') {
        attempt = 0;
        logger.info('whatsapp_conectado');
        onOpen?.(sock);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;

        if (statusCode === DisconnectReason.loggedOut) {
          logger.error('whatsapp_sessao_encerrada', {
            acao: 'apague DATA_DIR/whatsapp-auth e rode o bot de novo para logar',
          });
          stopped = true;
          return;
        }

        if (stopped) return;

        attempt += 1;
        const delayMs = Math.min(5000 * attempt, 60000);
        logger.warn('whatsapp_desconectado', { status: statusCode, tentativa: attempt, espera_ms: delayMs });
        setTimeout(() => {
          if (!stopped) connect().catch((err) => logger.error('whatsapp_reconexao_falhou', { erro: err.message }));
        }, delayMs);
      }
    });

    sock.ev.on('messages.upsert', (upsert) => {
      onMessages?.(sock, upsert);
    });
  }

  await connect();

  return {
    stop() {
      stopped = true;
      sock?.end?.(undefined);
    },
  };
}
