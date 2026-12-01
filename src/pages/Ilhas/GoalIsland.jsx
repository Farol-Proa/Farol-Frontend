import { Position } from '@xyflow/react';
import Icon from '../../components/Icon';
import RoadmapConnector from './RoadmapConnector';

export default function FinalGoalNode({ data, isConnectable }) {
  return (
    <div className="roadmap-final-goal">
      <RoadmapConnector type="target" position={Position.Left} ativo={isConnectable && !data.etapaLigada}
        label="Entrada de conexão do objetivo final" />
      <Icon name={data.concluido ? 'check' : 'target'} size={26} />
      <div>
        <p>{data.concluido ? 'Objetivo alcançado' : 'Objetivo final'}</p>
        <strong>{data.title}</strong>
      </div>
    </div>
  );
}
