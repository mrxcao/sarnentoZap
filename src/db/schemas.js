// Validação das coleções no próprio MongoDB ($jsonSchema) e constantes de domínio.
// Estes schemas espelham o CLAUDE.md. Mudou aqui, mude lá também.

export const TIPOS_EVENTO = ['consulta', 'prova', 'evento', 'outro'];
export const STATUS_EVENTO = ['agendado', 'realizado', 'cancelado'];

const nullableString = { bsonType: ['string', 'null'] };

export const eventosSchema = {
  bsonType: 'object',
  required: [
    'tipo',
    'titulo',
    'dataEvento',
    'status',
    'mensagemOrigemId',
    'revisar',
    'criadoEm',
    'atualizadoEm',
  ],
  properties: {
    tipo: { enum: TIPOS_EVENTO },
    titulo: { bsonType: 'string', minLength: 1 },
    dataEvento: { bsonType: 'date' },
    pessoa: nullableString,
    profissional: nullableString,
    local: nullableString,
    status: { enum: STATUS_EVENTO },
    mensagemOrigemId: { bsonType: 'string', minLength: 1 },
    textoOrigem: nullableString,
    revisar: { bsonType: 'bool' },
    criadoEm: { bsonType: 'date' },
    atualizadoEm: { bsonType: 'date' },
  },
};

export const mensagensSchema = {
  bsonType: 'object',
  required: ['mensagemId', 'grupo', 'remetente', 'timestamp', 'tipo', 'criadoEm'],
  properties: {
    mensagemId: { bsonType: 'string', minLength: 1 },
    grupo: { bsonType: 'string', minLength: 1 },
    remetente: { bsonType: 'string', minLength: 1 },
    timestamp: { bsonType: 'date' },
    tipo: { bsonType: 'string', minLength: 1 },
    texto: nullableString,
    arquivoId: { bsonType: ['objectId', 'null'] },
    criadoEm: { bsonType: 'date' },
  },
};

export const arquivosSchema = {
  bsonType: 'object',
  required: ['mensagemOrigemId', 'hashSha256', 'mime', 'caminho', 'status', 'criadoEm'],
  properties: {
    mensagemOrigemId: { bsonType: 'string', minLength: 1 },
    hashSha256: { bsonType: 'string', pattern: '^[a-f0-9]{64}$' },
    mime: { bsonType: 'string', minLength: 1 },
    nome: nullableString,
    tamanhoBytes: { bsonType: ['int', 'long', 'double', 'null'] },
    caminho: { bsonType: 'string', minLength: 1 },
    textoExtraido: nullableString,
    status: { enum: ['pendente', 'extraido', 'falhou', 'recusado'] },
    criadoEm: { bsonType: 'date' },
  },
};

export const COLECOES = {
  eventos: eventosSchema,
  mensagens: mensagensSchema,
  arquivos: arquivosSchema,
};
