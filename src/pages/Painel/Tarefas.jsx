import { useState } from 'react';
import Icon from '../../components/Icon';
import { formatarPrazo } from '../../dashboard/taskDates';

function Tarefas({ objetivos, onNavegar, tarefas, onAlternarTarefa, onRemoverTarefa }) {
  const [erro, setErro] = useState('');

  const [escolhendoIlha, setEscolhendoIlha] = useState(false);
  const [ilhaId, setIlhaId] = useState('');
  const ilhas = objetivos.flatMap((mapa) =>
    (mapa.etapas ?? []).map((ilha) => ({ id: ilha.id, objetivoId: mapa.id, nome: ilha.texto, mapa: mapa.nome }))
  );

  function abrirFormulario(ilha) {
    setEscolhendoIlha(false);
    onNavegar('Ilhas', { objetivoId: ilha.objetivoId, etapaId: ilha.id });
  }

  async function executarAcao(acao) {
    setErro('');
    try {
      await acao();
    } catch (requestError) {
      setErro(requestError.message || 'Não foi possível atualizar a tarefa.');
    }
  }

  return (
    <article className="painel-card min-w-0 p-4">
      <header className="painel-section-heading">
        <h3>Minhas tarefas</h3>
        <button type="button" className="painel-tarefa-nova" aria-label="Criar tarefa" title="Criar tarefa"
          aria-expanded={ilhas.length === 1 ? undefined : escolhendoIlha}
          onClick={() => ilhas.length === 1 ? abrirFormulario(ilhas[0]) : setEscolhendoIlha(!escolhendoIlha)}>
          <Icon name="plus" size={20} />
        </button>
      </header>
      {escolhendoIlha && (ilhas.length ? (
        <form className="painel-tarefa-destino" onSubmit={(event) => {
          event.preventDefault();
          const ilha = ilhas.find((item) => String(item.id) === ilhaId);
          if (ilha) abrirFormulario(ilha);
        }}>
          <label htmlFor="ilha-tarefa">Em qual ilha deseja criar a tarefa?</label>
          <select id="ilha-tarefa" required value={ilhaId} onChange={(event) => setIlhaId(event.target.value)}>
            <option value="">Selecione uma ilha</option>
            {ilhas.map((ilha) => <option key={ilha.id} value={ilha.id}>{ilha.mapa} · {ilha.nome}</option>)}
          </select>
          <button type="submit">Abrir formulário</button>
        </form>
      ) : (
        <div className="painel-tarefa-destino">
          <p>Crie uma ilha para adicionar sua primeira tarefa.</p>
          <button type="button" onClick={() => onNavegar('Ilhas')}>Abrir mapas</button>
        </div>
      ))}
      {erro && (
        <p role="alert" className="text-xs text-red-300">
          {erro}
        </p>
      )}

      {tarefas.length === 0 ? (
        <p className="text-xs leading-relaxed text-farol-muted">Nenhuma tarefa cadastrada ainda.</p>
      ) : (
        <div className="painel-tarefas-lista" role="region" aria-label="Lista de tarefas" tabIndex={0}>
          {tarefas.map((tarefa) => (
            <div className="item-tarefa" key={tarefa.id}>
              <label>
                <input
                  type="checkbox"
                  checked={tarefa.concluida}
                  onChange={() => executarAcao(() => onAlternarTarefa(tarefa.id, tarefa.concluida))}
                />
                <span className={tarefa.concluida ? 'tarefa-concluida' : ''}>
                  {tarefa.texto}
                  <small className="mt-1 block text-xs text-farol-muted">
                    {tarefa.objetivoNome} · {tarefa.etapaNome}
                    {tarefa.prazo && ` · Prazo ${formatarPrazo(tarefa.prazo)}`}
                  </small>
                </span>
              </label>

              <button
                type="button"
                className="remover-tarefa"
                onClick={() => executarAcao(() => onRemoverTarefa(tarefa.id))}
                aria-label={`Remover tarefa ${tarefa.texto}`}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default Tarefas;
