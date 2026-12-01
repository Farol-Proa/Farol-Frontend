import { useRef, useState } from 'react';
import Icon from '../../components/Icon';

export default function EdicaoRoadmap({ open, onOpenChange, etapas, onCreate, onDelete, destacarEdicao, onFimDestaque }) {
  const [stageId, setStageId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const trigger = useRef(null);
  const etapa = etapas.find(item => String(item.id) === stageId);

  function close() {
    onOpenChange(false);
    setError('');
    trigger.current.focus();
  }

  async function remove() {
    if (!etapa || busy || !window.confirm(`Excluir permanentemente a ilha “${etapa.texto}”?`)) return;
    setBusy(true);
    setError('');
    try {
      await onDelete(etapa.id);
      setStageId('');
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível excluir a ilha.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="roadmap-editor" onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    }}>
      <button type="button" className={`roadmap-editor-toggle${destacarEdicao ? ' roadmap-editor-toggle-destaque' : ''}`} ref={trigger}
        aria-label="Editar mapa" title="Editar mapa e criar ilhas" aria-expanded={open}
        onAnimationEnd={destacarEdicao ? onFimDestaque : undefined}
        aria-controls="roadmap-edicao" onClick={() => open ? close() : onOpenChange(true)}>
        <Icon name="edit" size={18} />
      </button>
      <div id="roadmap-edicao" className="roadmap-editor-panel" hidden={!open}>
        <div className="roadmap-editor-actions">
          <button type="button" className="mare-botao mare-botao-primario roadmap-editor-add" onClick={onCreate}>
            <Icon name="plus" size={15} /> Criar ilha
          </button>
          {etapas.length > 0 && (
            <>
              <select className="mare-campo" aria-label="Ilha a excluir" value={etapa ? stageId : ''}
                disabled={busy} onChange={event => { setStageId(event.target.value); setError(''); }}>
                <option value="">Escolha a ilha</option>
                {etapas.map(item => <option key={item.id} value={item.id}>{item.texto}</option>)}
              </select>
              <button type="button" className="mare-botao mare-botao-perigo" disabled={!etapa || busy} onClick={remove}>
                <Icon name="trash" size={15} /> {busy ? 'Excluindo…' : 'Excluir ilha'}
              </button>
            </>
          )}
        </div>
        {etapas.length > 0 && (
          <p className="roadmap-connection-hint">Ligue o ponto amarelo a um ponto branco, por arraste ou dois cliques. Para excluir, selecione a linha.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
