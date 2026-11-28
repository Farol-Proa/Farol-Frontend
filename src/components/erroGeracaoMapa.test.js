import test from 'node:test';
import assert from 'node:assert/strict';
import { mensagemErroGeracaoMapa } from './erroGeracaoMapa.js';

test('mostra orientação temporária para o código de indisponibilidade da IA', () => {
  const mensagem = mensagemErroGeracaoMapa({
    code: 'AI_TEMPORARILY_UNAVAILABLE',
    message: 'Mensagem técnica do backend.',
  });

  assert.equal(
    mensagem,
    'A IA está ocupada ou indisponível agora. Nenhum mapa foi criado. Tente novamente em alguns minutos.',
  );
});

test('orienta a criação manual quando a IA não está configurada', () => {
  assert.equal(
    mensagemErroGeracaoMapa({ code: 'AI_NOT_CONFIGURED', status: 503 }),
    'A geração por IA não está configurada no momento. Nenhum mapa foi criado. Você pode criar o mapa manualmente.',
  );
});

test('usa uma mensagem útil para 502 e 503 sem código estruturado', () => {
  for (const status of [502, 503]) {
    assert.equal(
      mensagemErroGeracaoMapa({ status, message: 'Erro ao comunicar com o servidor.' }),
      'A IA está ocupada ou indisponível agora. Nenhum mapa foi criado. Tente novamente em alguns minutos.',
    );
  }
});

test('preserva as demais mensagens de erro da requisição', () => {
  assert.equal(mensagemErroGeracaoMapa({ status: 400, message: 'Título inválido.' }), 'Título inválido.');
});
