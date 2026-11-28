import { Handle, Position } from '@xyflow/react';
import Icon from '../../components/Icon';

export default function FinalGoalNode({ data }) {
  return (
    <div className="roadmap-final-goal">
      <Handle type="target" position={Position.Left} className="roadmap-handle"
        isConnectable={false} isConnectableStart={false} isConnectableEnd={false} aria-hidden="true" />
      <Icon name={data.concluido ? 'check' : 'target'} size={26} />
      <div>
        <p>{data.concluido ? 'Objetivo alcançado' : 'Objetivo final'}</p>
        <strong>{data.title}</strong>
      </div>
    </div>
  );
}
