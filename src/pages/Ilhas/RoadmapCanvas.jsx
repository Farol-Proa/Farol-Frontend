import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  applyNodeChanges,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useStore,
  useStoreApi,
  useViewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Icon from '../../components/Icon';
import { NODE_WIDTH } from './data';
import { edgeTypes } from './edges';
import { nodeTypes } from './IslandNode';
import FinalGoalNode from './GoalIsland';

const FINAL_GOAL_ID = 'objetivo-final';
const FINAL_GOAL_EDGE_ID = 'conexao-objetivo-final';
const GAP_BEFORE_GOAL = 96;
const flowNodeTypes = { ...nodeTypes, finalGoal: FinalGoalNode };

const gridColorByTheme = {
  'oceano-noturno': 'rgba(252, 252, 252, 0.14)',
  'oceano-profundo': 'rgba(93, 122, 255, 0.18)',
  'contraste-suave': 'rgba(255, 255, 255, 0.08)',
};

function finalGoalPosition(islandNodes) {
  if (!islandNodes.length) return { x: 0, y: 0 };

  // A ligação segue a ordem das etapas, mas o destino fica à direita de todo o mapa.
  const rightmostX = Math.max(...islandNodes.map((island) => island.position.x));
  return { x: rightmostX + NODE_WIDTH + GAP_BEFORE_GOAL, y: islandNodes.at(-1).position.y };
}

function createNodes(roadmap, onSelectIsland, opcoes = {}) {
  const { exibirBarco = true, exibirProgressoNos = true } = opcoes;
  const islands = roadmap.islands.map((island, index) => ({
    id: island.id,
    type: 'island',
    position: island.position,
    data: {
      ...island,
      index,
      onSelect: () => onSelectIsland(island.id),
      exibirBarco,
      exibirProgressoNos,
    },
    style: { width: NODE_WIDTH },
    deletable: false,
    draggable: true,
  }));

  return [
    ...islands,
    {
      id: FINAL_GOAL_ID,
      type: 'finalGoal',
      position: finalGoalPosition(islands),
      data: { title: roadmap.title, concluido: roadmap.objetivoConcluido },
      style: { width: NODE_WIDTH },
      deletable: false,
      draggable: false,
      selectable: false,
      connectable: false,
      focusable: false,
    },
  ];
}

function createEdges(roadmap, editandoConexoes) {
  const islandsById = new Map(roadmap.islands.map((island) => [island.id, island]));

  const edges = roadmap.connections.map((connection) => ({
    id: String(connection.id),
    source: String(connection.source),
    target: String(connection.target),
    type: 'roadmap',
    data: { status: islandsById.get(connection.target)?.status ?? 'locked' },
    ariaLabel: `Conexão de ${islandsById.get(connection.source)?.title} para ${islandsById.get(connection.target)?.title}`,
    selectable: editandoConexoes,
    focusable: editandoConexoes,
  }));
  const lastIsland = roadmap.islands.at(-1);
  if (lastIsland) {
    edges.push({
      id: FINAL_GOAL_EDGE_ID,
      source: lastIsland.id,
      target: FINAL_GOAL_ID,
      className: 'roadmap-final-edge',
      interactionWidth: 0,
      ariaLabel: `Da ilha ${lastIsland.title} ao objetivo final`,
      deletable: false,
      selectable: false,
      reconnectable: false,
      focusable: false,
    });
  }
  return edges;
}

function RoadmapChrome({ editandoConexoes, selecao, onExcluirConexao, removendoConexao }) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const { zoom } = useViewport();
  const store = useStoreApi();
  const mapa = useStore((state) => state.domNode);

  useEffect(() => {
    // A área clicável mantém um tamanho confortável mesmo com o mapa afastado.
    mapa?.style.setProperty('--roadmap-connector-size', `${Math.max(36, 30 / zoom)}px`);
  }, [mapa, zoom]);

  useEffect(() => {
    if (!editandoConexoes) store.setState({ connectionClickStartHandle: null });
  }, [editandoConexoes, store]);
  return (
      <div className="roadmap-overlay roadmap-overlay-bottom">
        {selecao ? (
          <button className="roadmap-remove-connection" type="button" title={selecao.ariaLabel}
            disabled={removendoConexao} onClick={onExcluirConexao}>
            <Icon name="trash" size={15} />
            {removendoConexao ? 'Excluindo…' : 'Excluir conexão'}
          </button>
        ) : (
          <p className="roadmap-instructions">
            <Icon name="pointer" size={14} />
            Arraste para navegar ou mover ilhas. Role para dar zoom.
          </p>
        )}
        <div className="roadmap-controls" role="toolbar" aria-label="Controles de zoom">
          <button type="button" aria-label="Diminuir zoom" title="Diminuir zoom" onClick={() => zoomOut()}>
            <Icon name="minus" size={16} />
          </button>
          <span className="roadmap-zoom-value" aria-label="Nível de zoom">
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" aria-label="Aumentar zoom" title="Aumentar zoom" onClick={() => zoomIn()}>
            <Icon name="plus" size={16} />
          </button>
          <i aria-hidden="true" />
          <button
            type="button"
            aria-label="Enquadrar mapa"
            title="Enquadrar mapa"
            onClick={() => fitView({ padding: 0.18, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240 })}
          >
            <Icon name="maximize" size={16} />
          </button>
        </div>
      </div>
  );
}

function FlowCanvas({
  roadmap,
  onSelectIsland,
  onConnectPersist,
  onDeleteConnection,
  onPositionPersist,
  onError,
  editandoConexoes,
  temaOceano = 'oceano-noturno',
  exibirBarco = true,
  exibirProgressoNos = true,
}) {
  const [nodes, setNodes] = useNodesState(
    createNodes(roadmap, onSelectIsland, { exibirBarco, exibirProgressoNos }),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(createEdges(roadmap, editandoConexoes));
  const exclusaoEmCurso = useRef(false);
  const [removendoConexao, setRemovendoConexao] = useState(false);
  const selecionadas = edges.filter((edge) => edge.selectable && edge.selected);
  const selecao = editandoConexoes && selecionadas.length === 1 ? selecionadas[0] : null;

  useEffect(() => {
    setNodes(createNodes(roadmap, onSelectIsland, { exibirBarco, exibirProgressoNos }));
  }, [roadmap, onSelectIsland, setNodes, exibirBarco, exibirProgressoNos]);

  useEffect(() => {
    setEdges(createEdges(roadmap, editandoConexoes));
  }, [roadmap, editandoConexoes, setEdges]);

  const onNodesChange = useCallback((changes) => {
    setNodes((current) => {
      const updated = applyNodeChanges(changes, current);
      if (!changes.some((change) => change.type === 'position')) return updated;

      const islands = updated.filter((node) => node.type === 'island');
      return updated.map((node) => node.id === FINAL_GOAL_ID
        ? { ...node, position: finalGoalPosition(islands) }
        : node);
    });
  }, [setNodes]);

  const conexaoValida = useCallback(({ source, target }) => {
    if (!editandoConexoes || !source || !target || source === target ||
      source === FINAL_GOAL_ID || target === FINAL_GOAL_ID) return false;

    return !edges.some(
      (edge) =>
        (edge.source === source && edge.target === target) ||
        (edge.source === target && edge.target === source),
    );
  }, [editandoConexoes, edges]);

  const handleConnect = useCallback(async ({ source, target }) => {
    if (!conexaoValida({ source, target })) return;

    try {
      await onConnectPersist(source, target);
    } catch (error) {
      onError(error.message || 'Não foi possível criar a conexão.');
    }
  }, [conexaoValida, onConnectPersist, onError]);

  async function excluirConexaoSelecionada() {
    if (!selecao || exclusaoEmCurso.current) return;
    exclusaoEmCurso.current = true;
    setRemovendoConexao(true);
    onError('');
    try {
      await onDeleteConnection(selecao.id);
      setEdges((atuais) => atuais.filter((edge) => edge.id !== selecao.id));
    } catch (error) {
      onError(error.message || 'Não foi possível remover a conexão.');
    } finally {
      exclusaoEmCurso.current = false;
      setRemovendoConexao(false);
    }
  }

  function tratarTeclaConexao(event) {
    if (!selecao || (event.key !== 'Backspace' && event.key !== 'Delete')) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    excluirConexaoSelecionada();
  }

  const handleDragStop = useCallback(async (_, node) => {
    if (node.type !== 'island') return;

    const previous = roadmap.islands.find((island) => island.id === node.id)?.position;
    try {
      await onPositionPersist(node.id, node.position);
    } catch (error) {
      if (previous) onNodesChange([{ id: node.id, type: 'position', position: previous }]);
      onError(error.message || 'Não foi possível salvar a posição.');
    }
  }, [onPositionPersist, onError, roadmap.islands, onNodesChange]);

  const onNodeClick = useCallback((event, node) => {
    if (event.target.closest('.roadmap-handle')) return;
    if (node.type === 'island') onSelectIsland(node.id);
  }, [onSelectIsland]);

  return (
    <ReactFlow
      className={`roadmap-flow tema-${temaOceano}`}
      nodes={nodes}
      edges={edges}
      nodeTypes={flowNodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={handleConnect}
      isValidConnection={conexaoValida}
      connectionRadius={32}
      connectOnClick={editandoConexoes}
      onEdgeClick={editandoConexoes ? (event, edge) => {
        if (edge.selectable) event.currentTarget.focus();
      } : undefined}
      onKeyDown={tratarTeclaConexao}
      onNodeClick={onNodeClick}
      onNodeDragStop={handleDragStop}
      fitView
      fitViewOptions={{ padding: 0.18 }}
      minZoom={0.25}
      maxZoom={1.5}
      nodesConnectable={editandoConexoes}
      elementsSelectable
      deleteKeyCode={null}
      multiSelectionKeyCode={editandoConexoes ? null : undefined}
    >
      <Background
        variant={BackgroundVariant.Lines}
        gap={32}
        size={1}
        color={gridColorByTheme[temaOceano] || 'rgba(252, 252, 252, 0.14)'}
      />
      <RoadmapChrome editandoConexoes={editandoConexoes} selecao={selecao}
        onExcluirConexao={excluirConexaoSelecionada} removendoConexao={removendoConexao} />
    </ReactFlow>
  );
}

export default function RoadmapCanvas(props) {
  const {
    roadmap,
    renderEditor,
    temaOceano = 'oceano-noturno',
    exibirBarco = true,
    exibirProgressoNos = true,
  } = props;
  const [edicaoAberta, setEdicaoAberta] = useState(false);
  const editandoConexoes = edicaoAberta && roadmap.islands.length > 1;

  return (
    <section
      className={`roadmap-canvas tema-${temaOceano}`}
      aria-label={`Mapa de aprendizado: ${roadmap.title}`}
      onKeyDown={(event) => {
        if (!edicaoAberta || event.key !== 'Escape') return;
        setEdicaoAberta(false);
        event.currentTarget.querySelector('.roadmap-editor-toggle')?.focus();
      }}
    >
      <div className="roadmap-toolbar">
        {renderEditor(edicaoAberta, setEdicaoAberta)}
        <div className="roadmap-percurso">
          {roadmap.islands.length ? (
            <>Seu percurso <strong>{roadmap.islands.filter(island => island.status === 'done').length} de {roadmap.islands.length} ilhas</strong></>
          ) : 'Este mapa ainda não possui ilhas.'}
        </div>
      </div>
      <div className="roadmap-workspace">
        <FlowCanvas
          {...props}
          editandoConexoes={editandoConexoes}
          temaOceano={temaOceano}
          exibirBarco={exibirBarco}
          exibirProgressoNos={exibirProgressoNos}
        />
      </div>
    </section>
  );
}
