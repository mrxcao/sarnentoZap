import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLECOES, TIPOS_EVENTO, STATUS_EVENTO, eventosSchema } from '../../src/db/schemas.js';

test('todo campo obrigatório existe em properties', () => {
  for (const [nome, schema] of Object.entries(COLECOES)) {
    for (const campo of schema.required) {
      assert.ok(schema.properties[campo], `${nome}.${campo} é obrigatório mas não está em properties`);
    }
  }
});

test('eventos usa os tipos e status definidos no CLAUDE.md', () => {
  assert.deepEqual(TIPOS_EVENTO, ['consulta', 'prova', 'evento', 'outro']);
  assert.deepEqual(STATUS_EVENTO, ['agendado', 'realizado', 'cancelado']);
  assert.deepEqual(eventosSchema.properties.tipo.enum, TIPOS_EVENTO);
  assert.deepEqual(eventosSchema.properties.status.enum, STATUS_EVENTO);
});

test('eventos usa atualizadoEm (não atualizado_em)', () => {
  assert.ok(eventosSchema.properties.atualizadoEm);
  assert.equal(eventosSchema.properties.atualizado_em, undefined);
});

test('hash SHA-256 de arquivos é validado como 64 hexadecimais', () => {
  const re = new RegExp(COLECOES.arquivos.properties.hashSha256.pattern);
  assert.ok(re.test('a'.repeat(64)));
  assert.ok(!re.test('xyz'));
});
