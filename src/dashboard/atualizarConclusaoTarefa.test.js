import test from 'node:test';
import assert from 'node:assert/strict';
import { atualizarConclusaoTarefa } from './atualizarConclusaoTarefa.js';

const arvore = [{
  id: 1,
  etapas: [{ id: 2, tarefas: [{ id: 3, concluida: false }, { id: 4, concluida: false }] }],
}];

test('atualiza a conclusão da tarefa sem mutar os dados anteriores', () => {
  const atualizado = atualizarConclusaoTarefa(arvore, 3, true);

  assert.equal(atualizado[0].etapas[0].tarefas[0].concluida, true);
  assert.equal(arvore[0].etapas[0].tarefas[0].concluida, false);
  assert.equal(atualizado[0].etapas[0].tarefas[1], arvore[0].etapas[0].tarefas[1]);
});

test('mantém a árvore original quando o ID não existe ou o estado já é igual', () => {
  assert.equal(atualizarConclusaoTarefa(arvore, 999, true), arvore);
  assert.equal(atualizarConclusaoTarefa(arvore, 3, false), arvore);
});
