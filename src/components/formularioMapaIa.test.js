import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicialFormularioIa } from './formularioMapaIa.js';

test('cria um estado limpo para cada abertura do formulário de mapa por IA', () => {
  const primeiraAbertura = criarEstadoInicialFormularioIa();
  primeiraAbertura.titulo = 'Aprender Java';
  primeiraAbertura.preferencias = 'Mais exercícios';

  const reabertura = criarEstadoInicialFormularioIa();

  assert.notStrictEqual(reabertura, primeiraAbertura);
  assert.deepEqual(reabertura, {
    titulo: '',
    nivelConhecimento: 'INICIANTE',
    conhecimentosPrevios: '',
    disponibilidadeSemanalHoras: 10,
    prazoSemanas: 8,
    preferencias: '',
  });
});
