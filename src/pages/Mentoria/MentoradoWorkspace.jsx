import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import DialogoMare from '../../components/DialogoMare.jsx';
import ChatMentoria from './ChatMentoria.jsx';
import ReunioesMentoria from './ReunioesMentoria.jsx';
import OrientacoesMentoria from './OrientacoesMentoria.jsx';
import {
  enviarSolicitacaoMentoria,
  cancelarSolicitacaoMentoria,
  encerrarVinculoMentoria,
} from '../../services/mentoriaApi.js';

export default function MentoradoWorkspace({
  vinculoAtivo,
  solicitacaoPendente,
  mentoresDisponiveis = [],
  objetivos = [],
  tarefas = [],
  onRecarregar = () => {},
  onNavegar = () => {},
}) {
  const [abaAtiva, setAbaAtiva] = useState('visao-geral'); // 'visao-geral' | 'meu-mentor' | 'chat' | 'reunioes' | 'orientacoes'
  const [mentorModal, setMentorModal] = useState(null);
  const [objetivoSolicitacao, setObjetivoSolicitacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroSolicitacao, setErroSolicitacao] = useState('');
  const [buscaMentor, setBuscaMentor] = useState('');
  const [mensagemStatus, setMensagemStatus] = useState('');

  async function handleSolicitar(e) {
    e.preventDefault();
    if (enviando) return;
    if (!mentorModal || !objetivoSolicitacao.trim()) {
      setErroSolicitacao('Descreva o que você quer alcançar com a mentoria.');
      return;
    }

    setEnviando(true);
    setErroSolicitacao('');
    try {
      await enviarSolicitacaoMentoria({
        mentorId: mentorModal.id,
        objetivo: objetivoSolicitacao.trim(),
      });
      setMentorModal(null);
      setObjetivoSolicitacao('');
      setMensagemStatus('Solicitação enviada com sucesso! Aguarde a resposta do mentor.');
      setTimeout(() => setMensagemStatus(''), 5000);
      onRecarregar();
    } catch (err) {
      setErroSolicitacao(err.message || 'Não foi possível enviar a solicitação. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function handleCancelarSolicitacao(id) {
    if (!window.confirm('Deseja realmente cancelar esta solicitação de mentoria?')) return;
    try {
      await cancelarSolicitacaoMentoria(id);
      setMensagemStatus('Solicitação cancelada.');
      setTimeout(() => setMensagemStatus(''), 4000);
      onRecarregar();
    } catch (err) {
      alert(err.message || 'Erro ao cancelar solicitação.');
    }
  }

  async function handleEncerrarVinculo(id) {
    if (
      !window.confirm(
        'Deseja realmente encerrar sua mentoria? Todo o histórico de reuniões e orientações será preservado.'
      )
    ) {
      return;
    }
    try {
      await encerrarVinculoMentoria(id);
      setMensagemStatus('Mentoria encerrada.');
      setTimeout(() => setMensagemStatus(''), 4000);
      onRecarregar();
    } catch (err) {
      alert(err.message || 'Erro ao encerrar mentoria.');
    }
  }

  // Se não tem vínculo ativo e tem solicitação pendente
  if (!vinculoAtivo && solicitacaoPendente) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-6">
        <div className="p-8 rounded-3xl bg-(--mare-painel) border border-amber-500/30 shadow-2xl text-slate-100 space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <span className="p-3 rounded-2xl bg-amber-950/70 border border-amber-800">
              <Icon name="clock" size={26} />
            </span>
            <div>
              <h2 className="text-xl font-bold">Solicitação de Mentoria em Análise</h2>
              <p className="text-sm text-slate-300">
                Seu pedido foi enviado e está aguardando a resposta do mentor.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-(--mare-noite) border border-(--mare-contorno) space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Mentor Escolhido:</span>
                <p className="text-base font-semibold text-white">
                  {solicitacaoPendente.mentorNome || 'Mentor Farol'}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-950/70 border border-amber-700 text-amber-300">
                Aguardando Mentor
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-400">Seu Objetivo Informado:</span>
              <p className="text-sm text-slate-200 mt-1 italic leading-relaxed">
                "{solicitacaoPendente.objetivo}"
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => handleCancelarSolicitacao(solicitacaoPendente.id)}
              className="mare-botao mare-botao-perigo"
            >
              Cancelar Solicitação
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Se não tem vínculo ativo e não tem solicitação -> Vitrine de Mentores
  if (!vinculoAtivo) {
    const mentoresFiltrados = mentoresDisponiveis.filter((m) => {
      const termo = buscaMentor.toLowerCase();
      return (
        (m.nome || '').toLowerCase().includes(termo) ||
        (m.cargo || '').toLowerCase().includes(termo) ||
        (m.area || '').toLowerCase().includes(termo) ||
        (m.habilidades || []).some((h) => h.toLowerCase().includes(termo))
      );
    });

    return (
      <div className="space-y-6">
        {mensagemStatus && (
          <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-200 text-sm flex items-center gap-2">
            <Icon name="check" size={18} />
            <span>{mensagemStatus}</span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Encontre um mentor</h2>
            <p className="mt-1 text-sm text-farol-muted">Peça orientação a um profissional voluntário.</p>
          </div>
          {mentoresDisponiveis.length > 0 && (
            <div className="relative w-full max-w-md">
              <Icon name="search" size={17} className="mentoria-icone-busca" />
              <input
                type="search"
                aria-label="Buscar mentores"
                value={buscaMentor}
                onChange={(e) => setBuscaMentor(e.target.value)}
                placeholder="Nome, cargo, área ou habilidade"
                className="mare-campo mentoria-busca"
              />
            </div>
          )}
        </div>

        {/* Grid de Mentores */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentoresFiltrados.length === 0 ? (
            <p role="status" className="col-span-full rounded-2xl border border-(--mare-contorno) bg-(--mare-painel) p-6 text-sm text-farol-muted">
              {mentoresDisponiveis.length === 0
                ? 'Ainda não há mentores disponíveis. Volte mais tarde para ver novos perfis.'
                : 'Nenhum mentor corresponde à busca. Tente outro nome, área ou habilidade.'}
            </p>
          ) : (
            mentoresFiltrados.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between p-6 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) hover:border-sky-500/60 transition-all space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full mentoria-avatar flex items-center justify-center text-white font-bold text-lg">
                      {(m.nome || 'M').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">{m.nome}</h3>
                      <p className="text-xs text-sky-400 font-medium">{m.cargo}</p>
                      <p className="text-xs text-slate-400">{m.area}</p>
                    </div>
                  </div>

                  {m.bio && (
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {m.bio}
                    </p>
                  )}

                  {m.habilidades && m.habilidades.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.habilidades.slice(0, 4).map((h, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-[#12203E] border border-(--mare-contorno) text-[11px] text-slate-300"
                        >
                          {h}
                        </span>
                      ))}
                      {m.habilidades.length > 4 && (
                        <span className="text-[11px] text-slate-400 self-center">
                          +{m.habilidades.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-(--mare-contorno) flex items-center justify-between gap-2">
                  {m.linkedin ? (
                    <a
                      href={m.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-400 hover:text-sky-400 flex items-center gap-1 transition-colors"
                    >
                      <Icon name="external-link" size={13} />
                      <span>LinkedIn</span>
                    </a>
                  ) : <span />}

                  <button
                    type="button"
                    onClick={() => { setErroSolicitacao(''); setMentorModal(m); }}
                    className="mare-botao mare-botao-primario"
                  >
                    <span>Solicitar Mentoria</span>
                    <Icon name="arrow-right" size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal de Solicitação */}
        {mentorModal && (
          <DialogoMare
            className="mentoria-modal"
            aria-labelledby="solicitar-mentoria-titulo"
            bloqueado={enviando}
            onFechar={() => setMentorModal(null)}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-(--mare-contorno) pb-3">
                <h3 id="solicitar-mentoria-titulo" className="flex min-w-0 items-center gap-2 text-lg font-bold text-white">
                  <Icon name="users" size={20} className="shrink-0 text-sky-400" />
                  Solicitar Mentoria com {mentorModal.nome}
                </h3>
                <button
                  type="button"
                  onClick={() => setMentorModal(null)}
                  className="mare-botao mentoria-fechar"
                  aria-label="Fechar solicitação"
                  disabled={enviando}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              <form onSubmit={handleSolicitar} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) text-xs text-slate-300">
                  <strong className="block text-slate-100 mb-1">{mentorModal.cargo} • {mentorModal.area}</strong>
                  {mentorModal.bio}
                </div>

                <div>
                  <label htmlFor="objetivo-mentoria" className="block text-xs font-semibold text-slate-300 mb-1">
                    Qual o seu objetivo principal com esta mentoria? *
                  </label>
                  <textarea
                    id="objetivo-mentoria"
                    rows={4}
                    required
                    maxLength={1000}
                    value={objetivoSolicitacao}
                    onChange={(e) => setObjetivoSolicitacao(e.target.value)}
                    placeholder="Descreva suas metas, desafios atuais e em quais áreas você mais precisa de orientação..."
                    className="mare-campo resize-none"
                  />
                </div>

                {erroSolicitacao && <p role="alert" className="mare-aviso-erro"><Icon name="alertCircle" size={18} />{erroSolicitacao}</p>}

                <div className="mentoria-acoes-modal">
                  <button
                    type="button"
                    onClick={() => setMentorModal(null)}
                    className="mare-botao"
                    disabled={enviando}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviando}
                    className="mare-botao mare-botao-primario"
                  >
                    {enviando ? 'Enviando...' : 'Confirmar Envio'}
                  </button>
                </div>
              </form>
            </div>
          </DialogoMare>
        )}
      </div>
    );
  }

  // USUÁRIO POSSUI VÍNCULO ATIVO COM UM MENTOR!
  const abas = [
    { id: 'visao-geral', label: 'Visão Geral', icone: 'home' },
    { id: 'meu-mentor', label: 'Meu Mentor', icone: 'user' },
    { id: 'chat', label: 'Chat com o Mentor', icone: 'message-square' },
    { id: 'reunioes', label: 'Reuniões', icone: 'calendar' },
    { id: 'orientacoes', label: 'Orientações', icone: 'target' },
  ];

  return (
    <div className={abaAtiva === 'chat' ? 'mentoria-modo-chat' : 'space-y-6'}>
      {mensagemStatus && (
        <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-200 text-sm flex items-center gap-2">
          <Icon name="check" size={18} />
          <span>{mensagemStatus}</span>
        </div>
      )}

      {/* Menu de Abas do Mentorado */}
      <nav className="mentoria-navegacao" aria-label="Acompanhamento da mentoria">
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              aria-pressed={ativa}
              onClick={() => setAbaAtiva(aba.id)}
              className="mentoria-aba"
            >
              <Icon name={aba.icone} size={16} />
              <span>{aba.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Conteúdo das Abas */}
      {abaAtiva === 'visao-geral' && (
        <div className="space-y-6">
          {/* Card do Mentor */}
          <div className="p-6 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full mentoria-avatar flex items-center justify-center font-extrabold text-2xl text-white">
                {(vinculoAtivo.mentorNome || 'M').charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="text-xs text-sky-400 font-medium uppercase tracking-wider">
                  Seu Mentor Ativo
                </span>
                <h2 className="text-2xl font-bold text-white">{vinculoAtivo.mentorNome}</h2>
                <p className="text-sm text-slate-300">
                  {vinculoAtivo.mentorCargo} • {vinculoAtivo.mentorArea}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {vinculoAtivo.linkReuniao && (
                <a
                  href={vinculoAtivo.linkReuniao}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mare-botao"
                >
                  <Icon name="video" size={16} />
                  <span>Entrar na Sala Virtual</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setAbaAtiva('chat')}
                className="mare-botao mare-botao-primario"
              >
                <Icon name="message-square" size={16} />
                <span>Abrir Chat</span>
              </button>
            </div>
          </div>

          {/* Cards Rápidos de Status da Mentoria */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-2">
              <span className="text-xs text-slate-400 font-medium">Reuniões e Alinhamentos</span>
              <p className="text-xl font-bold text-white mt-1">Agenda de Mentoria</p>
              <p className="text-xs text-slate-400">
                Acesse horários agendados e entre na sala virtual com seu mentor.
              </p>
              <button
                type="button"
                onClick={() => setAbaAtiva('reunioes')}
                className="pt-1 text-xs font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1.5"
              >
                <span>Ver reuniões</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-2">
              <span className="text-xs text-slate-400 font-medium">Orientações do Mentor</span>
              <p className="text-xl font-bold text-white mt-1">Plano de Ação</p>
              <p className="text-xs text-slate-400">
                Consulte feedbacks, tarefas recomendadas e atualize seu status.
              </p>
              <button
                type="button"
                onClick={() => setAbaAtiva('orientacoes')}
                className="pt-1 text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1.5"
              >
                <span>Ver orientações</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-2">
              <span className="text-xs text-slate-400 font-medium">Comunicação Rápida</span>
              <p className="text-xl font-bold text-white mt-1">Chat Direto</p>
              <p className="text-xs text-slate-400">
                Tire dúvidas com seu mentor por mensagens em tempo real.
              </p>
              <button
                type="button"
                onClick={() => setAbaAtiva('chat')}
                className="pt-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5"
              >
                <span>Abrir chat</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {abaAtiva === 'meu-mentor' && (
        <div className="p-8 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) space-y-6 max-w-3xl">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full mentoria-avatar flex items-center justify-center font-extrabold text-3xl text-white">
              {(vinculoAtivo.mentorNome || 'M').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{vinculoAtivo.mentorNome}</h2>
              <p className="text-sm text-sky-400 font-medium">
                {vinculoAtivo.mentorCargo} • {vinculoAtivo.mentorArea}
              </p>
              <p className="text-xs text-slate-400 mt-1">{vinculoAtivo.mentorEmail}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) space-y-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Objetivo Inicial Acordado
            </h4>
            <p className="text-sm text-slate-200 italic leading-relaxed">
              "{vinculoAtivo.objetivo || 'Alinhamento geral de desenvolvimento'}"
            </p>
          </div>

          {vinculoAtivo.linkReuniao && (
            <div className="p-4 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-slate-400">Link Fixo da Sala de Reunião</h4>
                <p className="text-xs text-sky-300 truncate max-w-full mt-0.5">{vinculoAtivo.linkReuniao}</p>
              </div>
              <a
                href={vinculoAtivo.linkReuniao}
                target="_blank"
                rel="noopener noreferrer"
                className="mare-botao mare-botao-primario"
              >
                Abrir Sala
              </a>
            </div>
          )}

          <div className="pt-6 border-t border-(--mare-contorno) flex flex-wrap justify-between items-center gap-3">
            <span className="text-xs text-slate-500">
              Vínculo iniciado em {new Date(vinculoAtivo.iniciadoEm).toLocaleDateString('pt-BR')}
            </span>
            <button
              type="button"
              onClick={() => handleEncerrarVinculo(vinculoAtivo.id)}
              className="mare-botao mare-botao-perigo"
            >
              Encerrar Mentoria
            </button>
          </div>
        </div>
      )}

      {abaAtiva === 'chat' && (
        <ChatMentoria
          key={vinculoAtivo.id}
          vinculoId={vinculoAtivo.id}
          nomeContato={vinculoAtivo.mentorNome || 'Mentor'}
          cargoContato={vinculoAtivo.mentorCargo || 'Mentor'}
        />
      )}

      {abaAtiva === 'reunioes' && (
        <ReunioesMentoria
          vinculoId={vinculoAtivo.id}
          linkPadrao={vinculoAtivo.linkReuniao}
          permiteAgendar={false}
        />
      )}

      {abaAtiva === 'orientacoes' && (
        <OrientacoesMentoria
          vinculoId={vinculoAtivo.id}
          ehMentor={false}
          objetivosDisponiveis={objetivos}
        />
      )}
    </div>
  );
}
