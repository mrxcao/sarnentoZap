// Leitura e validação das variáveis de ambiente.
// Falha cedo: se algo obrigatório estiver faltando ou inválido, lança um erro
// listando todos os problemas de uma vez.

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'];

const REQUIRED = ['ANTHROPIC_API_KEY', 'MONGODB_URI', 'GROUP_IDS'];

function parseInteger(name, raw, { min }, errors) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    errors.push(`${name} deve ser um inteiro maior ou igual a ${min} (valor recebido: "${raw}")`);
    return null;
  }
  return value;
}

/**
 * Valida e normaliza a configuração.
 * @param {Record<string, string | undefined>} env normalmente process.env
 * @returns {object} configuração pronta para uso
 * @throws {Error} com a lista de todos os problemas encontrados
 */
export function loadConfig(env = process.env) {
  const errors = [];

  for (const name of REQUIRED) {
    if (!env[name] || env[name].trim() === '') {
      errors.push(`${name} é obrigatória`);
    }
  }

  const logLevel = env.LOG_LEVEL || 'info';
  if (!LOG_LEVELS.includes(logLevel)) {
    errors.push(`LOG_LEVEL deve ser um de: ${LOG_LEVELS.join(', ')}`);
  }

  const groupIds = (env.GROUP_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  if (env.GROUP_IDS && groupIds.length === 0) {
    errors.push('GROUP_IDS não contém nenhum id válido');
  }

  const retentionDays = parseInteger(
    'RETENTION_DAYS',
    env.RETENTION_DAYS ?? '90',
    { min: 1 },
    errors,
  );
  const maxFileMb = parseInteger('MAX_FILE_MB', env.MAX_FILE_MB ?? '16', { min: 1 }, errors);

  if (errors.length > 0) {
    throw new Error(`Configuração inválida:\n - ${errors.join('\n - ')}`);
  }

  return {
    anthropicApiKey: env.ANTHROPIC_API_KEY,
    mongodbUri: env.MONGODB_URI,
    mongodbDb: env.MONGODB_DB || 'familia_bot',
    groupIds,
    triggerPrefix: env.TRIGGER_PREFIX || '!ask',
    retentionDays,
    maxFileMb,
    dataDir: env.DATA_DIR || './data',
    logLevel,
  };
}
