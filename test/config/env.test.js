import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../../src/config/env.js';

const valid = {
  ANTHROPIC_API_KEY: 'sk-test',
  MONGODB_URI: 'mongodb://localhost:27017/?authSource=admin',
  GROUP_IDS: '120363000000000000@g.us, 120363111111111111@g.us',
};

test('aceita configuração mínima válida e aplica padrões', () => {
  const cfg = loadConfig(valid);
  assert.equal(cfg.mongodbDb, 'familia_bot');
  assert.equal(cfg.triggerPrefix, '!ask');
  assert.equal(cfg.retentionDays, 90);
  assert.equal(cfg.maxFileMb, 16);
  assert.equal(cfg.dataDir, './data');
  assert.equal(cfg.logLevel, 'info');
  assert.deepEqual(cfg.groupIds, ['120363000000000000@g.us', '120363111111111111@g.us']);
});

test('lista todas as variáveis obrigatórias faltando de uma vez', () => {
  assert.throws(() => loadConfig({}), (err) => {
    assert.match(err.message, /ANTHROPIC_API_KEY é obrigatória/);
    assert.match(err.message, /MONGODB_URI é obrigatória/);
    assert.match(err.message, /GROUP_IDS é obrigatória/);
    return true;
  });
});

test('trata valor só com espaços como ausente', () => {
  assert.throws(() => loadConfig({ ...valid, ANTHROPIC_API_KEY: '   ' }), /ANTHROPIC_API_KEY é obrigatória/);
});

test('recusa LOG_LEVEL desconhecido', () => {
  assert.throws(() => loadConfig({ ...valid, LOG_LEVEL: 'verbose' }), /LOG_LEVEL deve ser um de/);
});

test('recusa RETENTION_DAYS que não é inteiro positivo', () => {
  assert.throws(() => loadConfig({ ...valid, RETENTION_DAYS: '0' }), /RETENTION_DAYS/);
  assert.throws(() => loadConfig({ ...valid, RETENTION_DAYS: 'abc' }), /RETENTION_DAYS/);
  assert.throws(() => loadConfig({ ...valid, RETENTION_DAYS: '1.5' }), /RETENTION_DAYS/);
});

test('recusa MAX_FILE_MB inválido', () => {
  assert.throws(() => loadConfig({ ...valid, MAX_FILE_MB: '-1' }), /MAX_FILE_MB/);
});

test('recusa GROUP_IDS composto só de vírgulas', () => {
  assert.throws(() => loadConfig({ ...valid, GROUP_IDS: ' , ,' }), /GROUP_IDS não contém/);
});
