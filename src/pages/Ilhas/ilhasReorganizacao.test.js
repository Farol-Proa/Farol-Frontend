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

test('Ilhas reorganização: MapHeader possui ação primária unificada e ação secundária de nova ilha', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  // Verifica que o botão unificado primário "Criar novo objetivo" existe
  assert.ok(
    source.includes('Criar novo objetivo'),
    'Deve existir o botão "Criar novo objetivo"'
  );
  assert.ok(
    source.includes('ilhas-btn-primary'),
    'O botão de criação de objetivo deve utilizar a classe primária da identidade Farol'
  );

  // Verifica que o botão secundário "Adicionar nova ilha" existe
  assert.ok(
    source.includes('Adicionar nova ilha'),
    'Deve existir o botão "Adicionar nova ilha"'
  );
  assert.ok(
    source.includes('ilhas-btn-secondary'),
    'O botão de nova ilha deve utilizar estilo de ação secundária'
  );

  // Verifica que não há botão solto duplicado "✨ Criar com IA" no cabeçalho do mapa
  const headerMatch = source.match(/function MapHeader[\s\S]*?<\/header>/);
  assert.ok(headerMatch, 'MapHeader deve estar presente');
  assert.equal(
    headerMatch[0].includes('✨ Criar com IA'),
    false,
    'O cabeçalho MapHeader não deve ter botão solto "✨ Criar com IA"'
  );
});

test('Ilhas reorganização: ModalEscolhaObjetivo possui ambas as opções Manual e IA', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  const modalEscolhaMatch = source.match(/function ModalEscolhaObjetivo[\s\S]*?<\/section>/);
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

  const modalIlhaMatch = source.match(/function ModalNovaIlha[\s\S]*?<\/section>/);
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

test('Ilhas: menu de ações mantém Criar novo objetivo, Adicionar nova ilha, Notas, Excluir e Início intactos', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');

  // Verifica presença da barra de menu de ações
  assert.ok(
    source.includes('ilhas-mentoria-menu'),
    'Deve possuir a barra de menu ilhas-mentoria-menu'
  );
  assert.ok(
    source.includes('ilhas-menu-actions-section'),
    'Deve possuir o grupo de ações de criação'
  );

  // Verifica que os botões de ação e ferramentas do menu foram todos preservados
  assert.ok(source.includes('Criar novo objetivo'), 'Deve manter o botão Criar novo objetivo');
  assert.ok(source.includes('Adicionar nova ilha'), 'Deve manter o botão Adicionar nova ilha');
  assert.ok(source.includes('Notas'), 'Deve manter o botão Notas');
  assert.ok(source.includes('Excluir'), 'Deve manter o botão Excluir');
  assert.ok(source.includes('← Início'), 'Deve manter o botão ← Início');
});

test('Ilhas: cards originais de mapas restaurados com formato e estrutura corretos flutuando acima do canvas', () => {
  const ilhasSourcePath = path.resolve(__dirname, '../Ilhas.jsx');
  const source = fs.readFileSync(ilhasSourcePath, 'utf-8');
  const cssPath = path.resolve(__dirname, '../Ilhas.css');
  const css = fs.readFileSync(cssPath, 'utf-8');

  // Verifica que RoadmapsStrip existe e é renderizado antes do RoadmapCanvas
  assert.ok(
    source.includes('function RoadmapsStrip'),
    'Deve possuir o componente RoadmapsStrip para seleção dos mapas'
  );
  assert.ok(
    source.includes('className="ilhas-goals"'),
    'Deve renderizar a seção com a classe original ilhas-goals'
  );
  assert.ok(
    source.includes('className={`goal-card ${selecionado ? \'active\' : \'\'}`}'),
    'Deve renderizar cada mapa com a classe original goal-card e estado active'
  );

  // Verifica posicionamento dos cards acima da área do mapa/canvas
  const roadmapsStripIndex = source.indexOf('<RoadmapsStrip');
  const roadmapCanvasIndex = source.indexOf('<RoadmapCanvas');
  assert.ok(
    roadmapsStripIndex !== -1 && roadmapCanvasIndex !== -1 && roadmapsStripIndex < roadmapCanvasIndex,
    'Os cards de mapas devem ficar posicionados ligeiramente acima da área do mapa/canvas'
  );

  // Verifica estilo no CSS: fundo amarelo/dourado, texto preto, elevação com sombra suave e distinção ativa
  assert.ok(
    css.includes('.ilhas-goals'),
    'CSS deve definir regras para .ilhas-goals'
  );
  assert.ok(
    css.includes('.goal-card'),
    'CSS deve definir regras para .goal-card'
  );
  assert.ok(
    css.includes('background: linear-gradient(145deg, #fce068'),
    'Cards devem possuir fundo amarelo/dourado da identidade Farol'
  );
  assert.ok(
    css.includes('color: #000000;'),
    'Cards devem possuir texto e informações internas em preto'
  );
  assert.ok(
    css.includes('box-shadow: 0 8px 22px'),
    'Cards devem possuir efeito sutil de elevação com sombra suave'
  );
  assert.ok(
    css.includes('.goal-card.active'),
    'CSS deve definir estilo específico para o card ativo selecionado'
  );
  assert.ok(
    css.includes('border: 2px solid #000000;'),
    'Card ativo deve possuir borda preta de destaque facilitando distinção visual'
  );
});
