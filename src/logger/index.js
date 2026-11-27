// Logger estruturado (uma linha JSON por evento).
// Regra do CLAUDE.md: nunca logar texto de mensagens, datas de consultas ou
// conteúdo de arquivos em nível "info". Quem chama é responsável por isso.

const ORDER = { debug: 10, info: 20, warn: 30, error: 40 };

export function createLogger({ level = 'info', write = (line) => process.stdout.write(line) } = {}) {
  const threshold = ORDER[level] ?? ORDER.info;

  function log(lvl, event, fields = {}) {
    if (ORDER[lvl] < threshold) return;
    const entry = { time: new Date().toISOString(), level: lvl, event, ...fields };
    write(`${JSON.stringify(entry)}\n`);
  }

  return {
    debug: (event, fields) => log('debug', event, fields),
    info: (event, fields) => log('info', event, fields),
    warn: (event, fields) => log('warn', event, fields),
    error: (event, fields) => log('error', event, fields),
  };
}
