import test from 'node:test';
import assert from 'node:assert/strict';
import { requisicaoAPI } from './api.js';

async function chamarAPIComErro({ status, corpo }) {
  const originalFetch = globalThis.fetch;
  const originalSessionStorage = globalThis.sessionStorage;
  globalThis.sessionStorage = { getItem: () => null };
  globalThis.fetch = async () => ({
    ok: false,
    status,
    text: async () => corpo,
  });

  try {
    await requisicaoAPI('/objetivos/gerar', { method: 'POST', body: '{}' });
    assert.fail('A requisição deveria falhar');
  } catch (erro) {
    return erro;
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.sessionStorage = originalSessionStorage;
  }
}

test('requisicaoAPI anexa status e codigo de erro do backend', async () => {
  const erro = await chamarAPIComErro({
    status: 503,
    corpo: JSON.stringify({
      codigo: 'AI_TEMPORARILY_UNAVAILABLE',
      erro: 'A geração está temporariamente indisponível.',
    }),
  });

  assert.equal(erro.status, 503);
  assert.equal(erro.code, 'AI_TEMPORARILY_UNAVAILABLE');
  assert.equal(erro.message, 'A geração está temporariamente indisponível.');
});

test('requisicaoAPI aceita code e message em erros estruturados', async () => {
  const erro = await chamarAPIComErro({
    status: 503,
    corpo: JSON.stringify({ code: 'AI_NOT_CONFIGURED', message: 'Configuração ausente.' }),
  });

  assert.equal(erro.status, 503);
  assert.equal(erro.code, 'AI_NOT_CONFIGURED');
  assert.equal(erro.message, 'Configuração ausente.');
});

test('requisicaoAPI não expõe o JSON genérico do Spring como mensagem', async () => {
  const corpo = JSON.stringify({
    timestamp: '2026-11-28T12:00:00.000+00:00',
    status: 503,
    error: 'Service Unavailable',
    path: '/api/objetivos/gerar',
  });
  const erro = await chamarAPIComErro({ status: 503, corpo });

  assert.equal(erro.status, 503);
  assert.equal(erro.message, 'Erro ao comunicar com o servidor.');
  assert.equal(erro.message.includes(corpo), false);
  assert.equal(erro.code, undefined);
});
