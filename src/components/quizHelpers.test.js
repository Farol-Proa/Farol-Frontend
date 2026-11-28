import test from 'node:test';
import assert from 'node:assert/strict';
import { construirRespostasQuiz, mapearCorrecoesQuiz, quizRespondido } from './quizHelpers.js';

const perguntas = [
  { id: 1, enunciado: 'Pergunta 1', alternativas: [{ id: 10, texto: 'A' }, { id: 11, texto: 'B' }] },
  { id: 2, enunciado: 'Pergunta 2', alternativas: [{ id: 20, texto: 'C' }, { id: 21, texto: 'D' }] },
];

test('só permite enviar quando cada pergunta tem alternativa selecionada', () => {
  assert.equal(quizRespondido(perguntas, { 1: 10 }), false);
  assert.equal(quizRespondido(perguntas, { 1: 10, 2: 21 }), true);
  assert.throws(() => construirRespostasQuiz(perguntas, { 1: 10 }), /cada pergunta/);
  assert.deepEqual(construirRespostasQuiz(perguntas, { 1: 10, 2: 21 }), [
    { perguntaId: 1, alternativaId: 10 },
    { perguntaId: 2, alternativaId: 21 },
  ]);
});

test('relaciona correções públicas apenas depois do resultado da tentativa', () => {
  const resultado = mapearCorrecoesQuiz(perguntas, [
    { perguntaId: '1', alternativaCorretaId: '11', correta: false, explicacao: 'B é a resposta.' },
  ]);

  assert.equal(resultado[0].alternativaCorreta.texto, 'B');
  assert.equal(resultado[0].correcao.explicacao, 'B é a resposta.');
  assert.equal(resultado[1].correcao, null);
});
