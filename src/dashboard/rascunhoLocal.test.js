import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveRascunho, salvarRascunho, lerRascunho, removerRascunho } from './rascunhoLocal.js';
import { estadoInicialNotas, notasReducer } from './notasState.js';

function memoria() {
  const dados = new Map();
  return { setItem: (k, v) => dados.set(k, v), getItem: (k) => dados.get(k) ?? null, removeItem: (k) => dados.delete(k) };
}

test('rascunhos sao isolados por usuario e nota e podem ser removidos', () => {
  const storage = memoria();
  const rascunho = { titulo: 'Local', conteudo: [], revisao: 2 };
  assert.equal(salvarRascunho(storage, 'pessoa', 9, rascunho), true);
  assert.deepEqual(lerRascunho(storage, 'pessoa', 9), rascunho);
  assert.equal(lerRascunho(storage, 'outra', 9), null);
  assert.equal(lerRascunho(storage, 'pessoa', 10), null);
  removerRascunho(storage, 'pessoa', 9);
  assert.equal(lerRascunho(storage, 'pessoa', 9), null);
  assert.equal(chaveRascunho(null, 9), null);
});

test('recuperar rascunho com conflito preserva a revisao e os dados do servidor', () => {
  const nota = { id: 9, titulo: 'Servidor', conteudo: [], revisao: 4 };
  const selecionada = notasReducer(estadoInicialNotas, { tipo: 'selecionar-nota', nota });
  const recuperada = notasReducer(selecionada, { tipo: 'restaurar-rascunho', rascunho: { titulo: 'Local', conteudo: [] }, conflito: true });
  assert.equal(recuperada.titulo, 'Local');
  assert.equal(recuperada.tituloSalvo, 'Servidor');
  assert.equal(recuperada.revisao, 4);
  assert.equal(recuperada.conflito, true);
});
