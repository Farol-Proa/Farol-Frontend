import test from 'node:test';
import assert from 'node:assert/strict';
import { criarUrlDaPagina, lerContextoDaRota, resolverPagina } from './routes.js';

test('resolve caminhos das telas principais e rejeita caminhos desconhecidos', () => {
  assert.equal(resolverPagina('/'), 'Início');
  assert.equal(resolverPagina('/mapas/42/ilhas/7'), 'Ilhas');
  assert.equal(resolverPagina('/anotacoes/12'), 'Anotações');
  assert.equal(resolverPagina('/calendario'), 'Calendário');
  assert.equal(resolverPagina('/configuracoes'), 'Configurações');
  assert.equal(resolverPagina('/desconhecida'), null);
});

test('cria URLs de mapa e ilha como caminhos e mantém tarefa/modal na consulta', () => {
  assert.equal(
    criarUrlDaPagina('Ilhas', { objetivoId: 42, etapaId: 7, tarefaId: 9, abrirModalIa: true }),
    '/mapas/42/ilhas/7?tarefaId=9&modal=ia',
  );
});

test('lê IDs numéricos e contextos de mapa a partir da URL', () => {
  assert.deepEqual(
    lerContextoDaRota('Ilhas', '?tarefaId=9&aba=conteudo', '/mapas/42/ilhas/7'),
    {
      objetivoId: 42,
      etapaId: 7,
      tarefaId: 9,
      abrirModal: false,
      abrirModalIa: false,
      aba: 'conteudo',
    },
  );
});

test('preserva o contexto de uma anotação em URL compartilhável', () => {
  const url = criarUrlDaPagina('Anotações', { objetivoId: 42, etapaId: 7, notaId: 13 });
  assert.equal(url, '/anotacoes?mapaId=42&ilhaId=7&notaId=13');
  assert.deepEqual(lerContextoDaRota('Anotações', url.slice(url.indexOf('?'))), {
    objetivoId: 42,
    etapaId: 7,
    notaId: 13,
  });
});
