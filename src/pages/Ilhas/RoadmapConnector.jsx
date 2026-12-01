import { Handle, useNodeId, useStore } from '@xyflow/react';
import { obterOrigemConexao } from './data';

export default function RoadmapConnector({ type, position, ativo, label }) {
  const alvo = useNodeId();
  const destacar = useStore((state) => {
    const source = obterOrigemConexao(state);
    return ativo && type === 'target' && !!source &&
      !!state.isValidConnection?.({ source, target: alvo, sourceHandle: null, targetHandle: null });
  });

  return (
    <Handle
      className={`roadmap-handle${destacar ? ' roadmap-handle-destino' : ''}`}
      type={type}
      position={position}
      isConnectable={ativo}
      isConnectableStart={ativo && type === 'source'}
      isConnectableEnd={ativo && type === 'target'}
      role="button"
      tabIndex={ativo ? 0 : -1}
      aria-hidden={!ativo}
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.click();
      }}
    >
      <span className="roadmap-connector-marker" aria-hidden="true" />
    </Handle>
  );
}
