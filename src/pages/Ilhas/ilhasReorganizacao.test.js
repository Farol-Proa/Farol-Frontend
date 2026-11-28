import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Ilhas reorganização: formulário ilhas-add-stage não fica permanentemente exposto na tela', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  // Garante que o form permanente foi removido da tela principal
  assert.equal(
    source.includes('<form className="ilhas-add-stage"'),
    false,
    'O formulário permanente ilhas-add-stage não deve mais existir na interface direta do mapa'
  );
});

test('Ilhas reorganização: ModalEscolhaObjetivo possui ambas as opções Manual e IA', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  const modalEscolhaMatch = source.match(/function ModalEscolhaObjetivo[\s\S]*?<\/DialogoMare>/);
  assert.ok(modalEscolhaMatch, 'ModalEscolhaObjetivo deve estar presente');
  const modalText = modalEscolhaMatch[0];

  assert.ok(modalText.includes('Criar manualmente'), 'Deve conter opção "Criar manualmente"');
  assert.ok(modalText.includes('Criar com IA'), 'Deve conter opção "Criar com IA"');
  assert.ok(modalText.includes('Controle total'), 'Deve descrever controle manual');
  assert.ok(modalText.includes('Farol IA'), 'Deve referenciar Farol IA');
  assert.ok(modalText.includes('ilhas-modal-close-btn'), 'Deve possuir botão acessível de fechar');
});

test('Ilhas reorganização: ModalNovaIlha possui título, descrição contextual, validações e botões de ação', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  const modalIlhaMatch = source.match(/function ModalNovaIlha[\s\S]*?<\/DialogoMare>/);
  assert.ok(modalIlhaMatch, 'ModalNovaIlha deve estar presente');
  const modalText = modalIlhaMatch[0];

  assert.ok(modalText.includes('Nova ilha'), 'Título do modal deve ser "Nova ilha"');
  assert.ok(modalText.includes('mapaNome'), 'Deve contextualizar o nome do mapa atual');
  assert.ok(modalText.includes('Título da ilha'), 'Deve possuir label de título da ilha');
  assert.ok(modalText.includes('Descrição'), 'Deve possuir campo de descrição');
  assert.ok(modalText.includes('Cancelar'), 'Deve possuir botão de Cancelar');
  assert.ok(modalText.includes('Criar ilha'), 'Deve possuir botão principal de submissão "Criar ilha"');
  assert.ok(modalText.includes('window.confirm'), 'Deve evitar descarte silencioso de dados preenchidos');
});

test('Ilhas reorganização: Estado vazio de objetivos também unifica no botão Criar novo objetivo', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  const emptyStateMatch = source.match(/className="ilhas-empty-state"[\s\S]*?<\/section>/);
  assert.ok(emptyStateMatch, 'ilhas-empty-state deve estar presente');
  const emptyText = emptyStateMatch[0];

  assert.ok(emptyText.includes('Criar novo objetivo'), 'Empty state deve usar "Criar novo objetivo"');
  assert.ok(emptyText.includes('setModalEscolhaAberto(true)'), 'Deve abrir o modal de escolha');
});

test('Ilhas: o cartão de criação pertence ao carrossel abaixo do canvas e abre a escolha de objetivo', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../Ilhas.jsx'), 'utf8');
  const strip = source.slice(source.indexOf('function RoadmapsStrip'), source.indexOf('function ModalEscolhaObjetivo'));
  assert.match(strip, /<CarrosselMapas[\s\S]+onClick=\{onOpenCreateGoal\}[\s\S]+Novo mapa[\s\S]+<\/CarrosselMapas>/);
  assert.ok(source.indexOf('<RoadmapsStrip') > source.indexOf('<RoadmapCanvas'));
  assert.match(source, /<RoadmapsStrip[\s\S]*?onOpenCreateGoal=\{\(\) => setModalEscolhaAberto\(true\)\}/);
});

test('Ilhas: o editor mantém a confirmação vinculada à ilha escolhida e a exclusão do mapa separada', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../Ilhas.jsx'), 'utf8');
  const editor = fs.readFileSync(path.join(__dirname, 'EdicaoRoadmap.jsx'), 'utf8');
  assert.match(source, /<EdicaoRoadmap[\s\S]*?onDelete=\{onRemoverIlha\}/);
  assert.match(source, /onDelete=\{excluirObjetivo\}/);
  assert.match(editor, /window.confirm\(.*etapa.texto/);
  assert.match(editor, /await onDelete\(etapa.id\)/);
});
