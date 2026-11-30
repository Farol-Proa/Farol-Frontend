import { useState, useEffect, useRef } from 'react';
import Icon from './Icon';
import FarolLuz from './FarolLuz';
import { obterDadosIntensivo } from '../services/intensivoApi';
import {
  definirNivelDemonstracao,
  podeDemonstrarIntensivo,
  simularIntensivo,
  useDemonstracaoIntensivo,
} from '../services/intensivoDemonstracao';
import {
  obterProximoMarcoParaCelebrar,
  marcarMarcoVisualizado,
} from '../services/intensivoMilestones';
import './CardIntensivoFarol.css';

function CardIntensivoFarol() {
  const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
  const usuarioId = usuario.id || usuario.email || 'padrao';

  const [dados, setDados] = useState(null);
  const [carregado, setCarregado] = useState(false);
  const [marcoCelebracao, setMarcoCelebracao] = useState(null);
  const nivelDemo = useDemonstracaoIntensivo();
  const emDemonstracao = nivelDemo !== null;
  const dialogo = useRef(null);

  useEffect(() => {
    let pedidoAtual = 0;
    async function carregarIntensivo() {
      const pedido = ++pedidoAtual;
      const resposta = await obterDadosIntensivo();
      // Uma resposta anterior pode chegar depois da atualização de hoje.
      if (pedido !== pedidoAtual) return;
      setDados(resposta);
      setCarregado(true);
      if (resposta) {
        const novoMarco = obterProximoMarcoParaCelebrar(usuarioId, resposta.marcos);
        setMarcoCelebracao((atual) => atual?.dias === novoMarco?.dias ? atual : novoMarco);
      }
    }
    carregarIntensivo();
    window.addEventListener('farol:intensivo-atualizado', carregarIntensivo);
    window.addEventListener('focus', carregarIntensivo);
    return () => {
      pedidoAtual++;
      window.removeEventListener('farol:intensivo-atualizado', carregarIntensivo);
      window.removeEventListener('focus', carregarIntensivo);
    };
  }, [usuarioId]);

  useEffect(() => {
    const modal = dialogo.current;
    if (emDemonstracao || !marcoCelebracao || !modal) return;
    modal.showModal();
    return () => modal.close();
  }, [emDemonstracao, marcoCelebracao]);

  function fecharCelebracao() {
    if (marcoCelebracao) {
      dialogo.current?.close();
      marcarMarcoVisualizado(usuarioId, marcoCelebracao.dias);
      setMarcoCelebracao(null);
    }
  }

  const controlesDemo = podeDemonstrarIntensivo() && (
    <div className="intensivo-demo" aria-label="Demonstração da sequência" role="group">
      {emDemonstracao ? (
        <>
          <span role="status">Demonstração · nível {nivelDemo} de 5</span>
          <div className="intensivo-demo-acoes">
            <button type="button" aria-label="Diminuir nível" disabled={nivelDemo === 0}
              onClick={() => definirNivelDemonstracao(nivelDemo - 1)}>−</button>
            <button type="button" aria-label="Aumentar nível" disabled={nivelDemo === 5}
              onClick={() => definirNivelDemonstracao(nivelDemo + 1)}>+</button>
            <button type="button" onClick={() => definirNivelDemonstracao(null)}>Voltar ao real</button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => definirNivelDemonstracao(dados?.nivelLuz ?? 0)}>
          Demonstrar níveis
        </button>
      )}
    </div>
  );

  const intensivo = emDemonstracao ? simularIntensivo(nivelDemo) : dados;
  if (!intensivo) {
    return (
      <article className="painel-card card-intensivo-farol" id="intensivo-farol">
        <h3>Intensivo do Farol</h3>
        <p role="status">
          {carregado ? 'Sequência indisponível no momento.' : 'Carregando sua sequência…'}
        </p>
        {controlesDemo}
      </article>
    );
  }

  const {
    diasConsecutivos,
    recordePessoal,
    concluiuHoje,
    nivelLuz,
    historico7Dias = [],
    proximoMarco,
    mensagem,
  } = intensivo;

  // Cálculo da barra de progresso para o próximo marco
  const percentualProximoMarco = proximoMarco
    ? Math.min(
        100,
        Math.round(((proximoMarco.dias - proximoMarco.diasRestantes) / proximoMarco.dias) * 100),
      )
    : 100;

  return (
    <article className="painel-card card-intensivo-farol" id="intensivo-farol">
      {/* Cabeçalho do Intensivo */}
      <header className="intensivo-header">
        <div className="intensivo-tag-wrapper">
          <span className="intensivo-tag">
            <Icon name="lighthouse" size={15} />
            <span>Intensivo do Farol</span>
          </span>
          {recordePessoal > 0 && (
            <span className="intensivo-recorde" title="Maior sequência alcançada">
              Recorde: {recordePessoal} {recordePessoal === 1 ? 'dia' : 'dias'}
            </span>
          )}
        </div>

        <div className="intensivo-dias-bloco">
          <h3 className="intensivo-dias-valor">
            {diasConsecutivos}{' '}
            <span className="intensivo-dias-rotulo">
              {diasConsecutivos === 1 ? 'dia consecutivo' : 'dias consecutivos'}
            </span>
          </h3>
        </div>
      </header>

      {/* Ilustração Visual da Luz do Farol */}
      <div className="intensivo-farol-visual">
        <FarolLuz nivelLuz={nivelLuz} />
      </div>
      {controlesDemo}

      {/* Status da Luz de Hoje & Mensagem Motivacional */}
      {!emDemonstracao && (
        <div
          className={`intensivo-status-banner ${concluiuHoje ? 'status-concluido' : 'status-pendente'}`}
        >
          <div className="intensivo-status-badge">
            <span className="intensivo-status-dot" aria-hidden="true" />
            <span className="intensivo-status-texto">
              {concluiuHoje ? 'Luz do Farol ativa hoje' : 'Aguardando tarefa de hoje'}
            </span>
          </div>
          <p className="intensivo-status-mensagem">
            {mensagem?.subtitulo ||
              (concluiuHoje
                ? 'Você concluiu sua tarefa de hoje! Seu farol continua iluminando seu caminho.'
                : 'Conclua uma tarefa hoje para acender seu farol e manter sua sequência viva.')}
          </p>
        </div>
      )}

      {/* Histórico dos Últimos 7 Dias */}
      {historico7Dias.length > 0 && (
        <div className="intensivo-historico-secao">
          <div className="intensivo-historico-rotulo">Últimos 7 dias</div>
          <div
            className="intensivo-historico-grid"
            role="list"
            aria-label="Histórico dos últimos 7 dias"
          >
            {historico7Dias.map((dia) => {
              const status = dia.status.toLowerCase();
              const statusClasse = status === 'pendente_hoje' ? 'pendente' : status;
              return (
                <div
                  key={dia.data}
                  className={`historico-dia-item ${statusClasse} ${dia.hoje ? 'dia-hoje' : ''}`}
                  role="listitem"
                  title={`${dia.diaSemana} (${dia.data}): ${
                    dia.concluiu
                      ? 'Tarefa concluída'
                      : dia.hoje
                        ? 'Hoje: aguardando conclusão'
                        : status === 'perdido'
                          ? 'Sem tarefa concluída'
                          : 'Futuro'
                  }`}
                >
                  <div className="historico-dia-indicador">
                    {dia.concluiu ? (
                      <span className="indicador-luz-acesa" aria-hidden="true">
                        <Icon name="sparkles" size={12} />
                      </span>
                    ) : dia.hoje ? (
                      <span className="indicador-luz-hoje" aria-hidden="true" />
                    ) : (
                      <span className="indicador-luz-apagada" aria-hidden="true" />
                    )}
                  </div>
                  <span className="historico-dia-nome">{dia.diaSemana}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Progresso do Próximo Marco */}
      {proximoMarco && (
        <div className="intensivo-proximo-marco">
          <div className="proximo-marco-info">
            <span className="proximo-marco-titulo">
              Próximo marco: <strong>{proximoMarco.titulo}</strong> ({proximoMarco.dias} dias)
            </span>
            <span className="proximo-marco-restantes">
              {proximoMarco.diasRestantes === 1
                ? 'Falta 1 dia'
                : `Faltam ${proximoMarco.diasRestantes} dias`}
            </span>
          </div>
          <div
            className="proximo-marco-barra-trilha"
            role="progressbar"
            aria-valuenow={percentualProximoMarco}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label={`Progresso para o marco ${proximoMarco.titulo}`}
          >
            <div
              className="proximo-marco-barra-preenchimento"
              style={{ width: `${percentualProximoMarco}%` }}
            />
          </div>
        </div>
      )}

      {/* Modal / Alerta de Celebração de Marco */}
      {!emDemonstracao && marcoCelebracao && (
        <dialog
          ref={dialogo}
          className="intensivo-celebracao-overlay"
          aria-labelledby="titulo-marco"
          onCancel={(evento) => {
            evento.preventDefault();
            fecharCelebracao();
          }}
        >
          <div className="intensivo-celebracao-modal">
            <div className="celebracao-icone-wrapper">
              <Icon name="lighthouse" size={32} />
            </div>
            <span className="celebracao-tag">Nova Conquista Desbloqueada!</span>
            <h4 id="titulo-marco" className="celebracao-titulo">
              {marcoCelebracao.titulo}
            </h4>
            <p className="celebracao-descricao">{marcoCelebracao.descricao}</p>
            <p className="celebracao-dias">
              Você manteve <strong>{marcoCelebracao.dias} dias consecutivos</strong> de
              consistência. Seu farol agora ilumina as águas com mais vigor!
            </p>
            <button type="button" className="celebracao-botao-fechar" onClick={fecharCelebracao}>
              Continuar iluminando
            </button>
          </div>
        </dialog>
      )}
    </article>
  );
}

export default CardIntensivoFarol;
