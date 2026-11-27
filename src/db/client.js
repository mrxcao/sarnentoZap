// Conexão com o MongoDB e criação das coleções com validação e índices.
// A validação é feita no banco ($jsonSchema) e também no código, antes de gravar.

import { MongoClient } from 'mongodb';
import { COLECOES } from './schemas.js';

export async function connect({ uri, dbName }) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  await client.db('admin').command({ ping: 1 });
  const db = client.db(dbName);
  return { client, db };
}

/**
 * Cria as coleções (se faltarem), aplica o $jsonSchema e garante os índices.
 * É idempotente: pode rodar a cada inicialização.
 */
export async function setupDatabase(db) {
  const existentes = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
  );

  for (const [nome, schema] of Object.entries(COLECOES)) {
    const validator = { $jsonSchema: schema };
    if (!existentes.has(nome)) {
      await db.createCollection(nome, { validator, validationLevel: 'strict' });
    } else {
      await db.command({ collMod: nome, validator, validationLevel: 'strict' });
    }
  }

  const eventos = db.collection('eventos');
  await eventos.createIndex({ pessoa: 1, dataEvento: 1 });
  await eventos.createIndex({ tipo: 1, status: 1 });
  await eventos.createIndex({ mensagemOrigemId: 1 }, { unique: true });

  const mensagens = db.collection('mensagens');
  await mensagens.createIndex({ mensagemId: 1 }, { unique: true });
  await mensagens.createIndex({ grupo: 1, timestamp: -1 });
  // Sem índice TTL: a retenção de mensagens e arquivos é feita por job diário (RETENTION_DAYS).

  const arquivos = db.collection('arquivos');
  await arquivos.createIndex({ hashSha256: 1 }, { unique: true });
  await arquivos.createIndex({ textoExtraido: 'text' });

  return { colecoes: Object.keys(COLECOES) };
}
