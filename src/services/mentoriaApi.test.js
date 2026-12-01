import test from 'node:test';
import assert from 'node:assert/strict';
import * as mentoriaApi from './mentoriaApi.js';

test('mentoriaApi encapsula endpoints com sucesso', async (t) => {
  const chamadas = [];
  const fetchOriginal = globalThis.fetch;
  const storageOriginal = globalThis.sessionStorage;

  globalThis.sessionStorage = {
    getItem(key) {
      if (key === 'token') return 'mock-jwt-token';
      return null;
    },
    removeItem() {},
    setItem() {},
  };

  globalThis.fetch = async (url, options = {}) => {
    chamadas.push({ url, options });
    return {
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify({ ok: true });
      },
    };
  };

  t.after(() => {
    globalThis.fetch = fetchOriginal;
    globalThis.sessionStorage = storageOriginal;
  });

  await mentoriaApi.obterVinculoAtivoMentorado();
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/meu-vinculo'), true);

  await mentoriaApi.listarMentoresDisponiveis();
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/mentores'), true);

  const dadosProfissionais = { linkedin: 'https://linkedin.com/in/teste', area: 'Tecnologia', disponibilidade: ['Noite'] };
  await mentoriaApi.candidatarMentor(dadosProfissionais);
  assert.match(chamadas.at(-1).url, /\/mentoria\/cadastro$/);
  assert.equal(chamadas.at(-1).options.headers.Authorization, 'Bearer mock-jwt-token');
  assert.deepEqual(JSON.parse(chamadas.at(-1).options.body), dadosProfissionais);

  await mentoriaApi.enviarSolicitacaoMentoria({ mentorId: 1, objetivo: 'Aprender React' });
  assert.equal(chamadas[chamadas.length - 1].options.method, 'POST');
  assert.equal(JSON.parse(chamadas[chamadas.length - 1].options.body).mentorId, 1);

  await mentoriaApi.listarMensagensMentoria(10);
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/vinculos/10/mensagens'), true);

  await mentoriaApi.enviarMensagemMentoria(10, 'Olá mentor!');
  assert.equal(chamadas[chamadas.length - 1].options.method, 'POST');
  assert.equal(JSON.parse(chamadas[chamadas.length - 1].options.body).conteudo, 'Olá mentor!');

  await mentoriaApi.listarReunioesMentoria(10);
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/vinculos/10/reunioes'), true);

  await mentoriaApi.criarReuniaoMentoria(10, { titulo: 'Reunião 1' });
  assert.equal(chamadas[chamadas.length - 1].options.method, 'POST');

  await mentoriaApi.listarOrientacoesMentoria(10);
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/vinculos/10/orientacoes'), true);

  await mentoriaApi.criarOrientacaoMentoria(10, { titulo: 'Orientação 1', conteudo: 'Conteúdo' });
  assert.equal(chamadas[chamadas.length - 1].options.method, 'POST');

  await mentoriaApi.listarObjetivosDoMentorado(5);
  assert.equal(chamadas[chamadas.length - 1].url.endsWith('/mentoria/mentor/mentorados/5/objetivos'), true);
});

test('mentoria diferencia ausência de dados de falha da API', async (t) => {
  const storageOriginal = globalThis.sessionStorage;
  globalThis.sessionStorage = { getItem: () => null };
  t.after(() => { globalThis.sessionStorage = storageOriginal; });

  const respostas = new Map([
    ['perfil-atual', () => new Response(null, { status: 404 })],
    ['meu-vinculo', () => new Response(null, { status: 204 })],
    ['minhas', () => Response.json([])],
    ['mentores', () => Response.json([])],
  ]);
  t.mock.method(globalThis, 'fetch', async (url) => respostas.get(url.split('/').at(-1))());

  assert.equal(await mentoriaApi.obterPerfilMentorAtual(), null);
  assert.deepEqual(await mentoriaApi.carregarMentoriaDoMentorado(), {
    vinculoAtivo: null,
    solicitacaoPendente: null,
    mentoresDisponiveis: [],
  });

  respostas.set('minhas', () => Response.json([{ id: 5, status: 'PENDENTE' }]));
  respostas.set('mentores', () => new Response(null, { status: 503 }));
  assert.equal((await mentoriaApi.carregarMentoriaDoMentorado()).solicitacaoPendente.id, 5);

  respostas.set('minhas', () => Response.json([]));
  await assert.rejects(mentoriaApi.carregarMentoriaDoMentorado, { status: 503 });
  respostas.set('meu-vinculo', () => Response.json({ id: 7 }));
  assert.equal((await mentoriaApi.carregarMentoriaDoMentorado()).vinculoAtivo.id, 7);
});
