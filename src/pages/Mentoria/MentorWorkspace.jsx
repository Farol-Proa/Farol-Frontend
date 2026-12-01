import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import DialogoMare from '../../components/DialogoMare.jsx';
import ErrorBoundary from '../../components/ErrorBoundary.jsx';
import ChatMentoria from './ChatMentoria.jsx';
import ReunioesMentoria from './ReunioesMentoria.jsx';
import OrientacoesMentoria from './OrientacoesMentoria.jsx';
import AcompanhamentoMentorado from './AcompanhamentoMentorado.jsx';
import {
  responderSolicitacaoMentoria,
  atualizarLinkReuniaoMentor,
  encerrarVinculoMentoria,
} from '../../services/mentoriaApi.js';

const ferramentas = [
  { id: 'evolucao', label: 'Evolução do mentorado', icone: 'trending-up' },
  { id: 'chat', label: 'Chat', icone: 'message-square' },
  { id: 'reunioes', label: 'Reuniões', icone: 'calendar' },
  { id: 'orientacoes', label: 'Orientações', icone: 'notebook' },
];

function linkHttp(valor) {
  try {
    const link = new URL(valor);
    return ['https:', 'http:'].includes(link.protocol) ? link.href : null;
  } catch {
    return null;
  }
}

function MenuMentor({ itens, ativa, onSelecionar, label, principal = false }) {
  return (
    <nav className={principal ? 'mentoria-navegacao mentor-navegacao-principal' : 'mentoria-navegacao'} aria-label={label}>
      {itens.map(({ id, label: texto, icone }) => (
        <button key={id} type="button" aria-pressed={ativa === id} onClick={() => onSelecionar(id)}
          className="mentoria-aba">
          <Icon name={icone} size={principal ? 18 : 16} />
          {texto}
        </button>
      ))}
    </nav>
  );
}

export function MenuPrincipalMentor({ aba, onSelecionar, totalSolicitacoes }) {
  const abas = [
    { id: 'visao-geral', label: 'Visão geral', icone: 'home' },
    { id: 'solicitacoes', label: totalSolicitacoes == null ? 'Solicitações' : `Solicitações (${totalSolicitacoes})`, icone: 'mail' },
    { id: 'mentorados', label: 'Mentorados', icone: 'users' },
    { id: 'perfil', label: 'Meu perfil', icone: 'user' },
  ];
  const ativa = ferramentas.some((item) => item.id === aba) ? 'mentorados' : aba;
  return <MenuMentor itens={abas} ativa={ativa} onSelecionar={onSelecionar} label="Seções da área do mentor" principal />;
}

export default function MentorWorkspace({
  perfilMentor,
  mentorados: vinculos = [],
  solicitacoes = [],
  onRecarregar = () => {},
  abaEscolhida,
  setAbaAtiva,
}) {
  const mentorados = vinculos.filter((item) => item.status === 'ATIVO');
  const historico = vinculos.filter((item) => item.status === 'ENCERRADO');
  const ferramentaAtiva = ferramentas.some((item) => item.id === abaEscolhida);
  const abaAtiva = ferramentaAtiva && !mentorados.length ? 'mentorados' : abaEscolhida;
  const [mentoradoFoco, setMentoradoFoco] = useState(() => mentorados[0] || null);

  // Modais de Solicitação
  const [modalAceitar, setModalAceitar] = useState(null);
  const [linkReuniaoAceite, setLinkReuniaoAceite] = useState(perfilMentor?.linkReuniaoPadrao || '');
  const [respondendo, setRespondendo] = useState(false);

  // Modal Atualizar Link Padrão
  const [modalLink, setModalLink] = useState(null);
  const [novoLink, setNovoLink] = useState('');
  const [salvandoLink, setSalvandoLink] = useState(false);

  const [mensagemStatus, setMensagemStatus] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const [encerrandoId, setEncerrandoId] = useState(null);

  const mentoradoAtual = mentorados.find((m) => m.id === mentoradoFoco?.id) || mentorados[0] || null;

  async function handleResponder(solicitacaoId, aceitar, link) {
    if (respondendo) return;
    setErroAcao('');
    const sala = aceitar ? linkHttp(link?.trim()) : null;
    if (aceitar && !sala) {
      setErroAcao('Informe um endereço completo para a sala de reunião.');
      return;
    }
    setRespondendo(true);
    try {
      await responderSolicitacaoMentoria(solicitacaoId, {
        aceitar,
        linkReuniao: sala,
      });
      setModalAceitar(null);
      setMensagemStatus(aceitar ? 'Solicitação aceita! Mentorado vinculado com sucesso.' : 'Solicitação recusada.');
      setTimeout(() => setMensagemStatus(''), 5000);
      onRecarregar();
    } catch (err) {
      setErroAcao(err.message || 'Erro ao responder solicitação.');
    } finally {
      setRespondendo(false);
    }
  }

  async function handleSalvarLinkVinculo(e) {
    e.preventDefault();
    if (!modalLink || salvandoLink) return;
    const link = linkHttp(novoLink.trim());
    if (!link) {
      setErroAcao('Informe um endereço completo para a sala de reunião.');
      return;
    }

    setSalvandoLink(true);
    setErroAcao('');
    try {
      await atualizarLinkReuniaoMentor(modalLink.id, link);
      setModalLink(null);
      setNovoLink('');
      setMensagemStatus('Link de reunião do vínculo atualizado com sucesso!');
      setTimeout(() => setMensagemStatus(''), 4000);
      onRecarregar();
    } catch (err) {
      setErroAcao(err.message || 'Erro ao atualizar link.');
    } finally {
      setSalvandoLink(false);
    }
  }

  async function encerrar(vinculo) {
    if (encerrandoId != null || !window.confirm(`Encerrar a mentoria de ${vinculo.mentoradoNome}? O histórico será preservado.`)) return;
    setErroAcao('');
    setEncerrandoId(vinculo.id);
    try {
      await encerrarVinculoMentoria(vinculo.id);
      setMensagemStatus('Mentoria encerrada. Você pode consultá-la no histórico.');
      await onRecarregar();
    } catch (error) {
      setErroAcao(error.message || 'Não foi possível encerrar a mentoria.');
    } finally {
      setEncerrandoId(null);
    }
  }

  return (
    <div className={abaAtiva === 'chat' ? 'mentoria-modo-chat' : 'space-y-6'}>
      {mensagemStatus && (
        <div role="status" className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-200 text-sm flex items-center gap-2">
          <Icon name="check" size={18} />
          <span>{mensagemStatus}</span>
        </div>
      )}
      {erroAcao && !modalAceitar && !modalLink && (
        <p role="alert" className="mare-aviso-erro"><Icon name="alertCircle" size={18} />{erroAcao}</p>
      )}

      {(abaAtiva === 'mentorados' || ferramentaAtiva) && mentorados.length > 0 && (
        <MenuMentor itens={ferramentas} ativa={abaAtiva} onSelecionar={setAbaAtiva} label="Ferramentas para acompanhar mentorados" />
      )}

      {/* 1. VISÃO GERAL */}
      {abaAtiva === 'visao-geral' && (
        <div className="space-y-6">
          {/* Card Mentor Info */}
          <div className="p-6 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full mentoria-avatar flex items-center justify-center font-extrabold text-2xl text-white">
                {(perfilMentor?.nome || 'M').charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950 border border-emerald-700 text-emerald-300 uppercase tracking-wider">
                  Mentor Homologado
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">{perfilMentor?.nome}</h2>
                <p className="text-sm text-slate-300">
                  {perfilMentor?.cargo} • {perfilMentor?.area}
                </p>
              </div>
            </div>

            {linkHttp(perfilMentor?.linkReuniaoPadrao) && (
              <a
                href={linkHttp(perfilMentor.linkReuniaoPadrao)}
                target="_blank"
                rel="noopener noreferrer"
                className="mare-botao"
              >
                <Icon name="video" size={16} />
                <span>Minha Sala Virtual Padrão</span>
              </a>
            )}
          </div>

          {/* Cards de Métricas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-1">
              <span className="text-xs text-slate-400 font-medium">Mentorados Ativos</span>
              <p className="text-3xl font-extrabold text-sky-400">{mentorados.length}</p>
              <p className="text-xs text-slate-500">pessoas sob sua mentoria</p>
            </div>

            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-1">
              <span className="text-xs text-slate-400 font-medium">Solicitações Pendentes</span>
              <p className="text-3xl font-extrabold text-amber-400">{solicitacoes.length}</p>
              <p className="text-xs text-slate-500">aguardando sua resposta</p>
            </div>

            <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) space-y-1">
              <span className="text-xs text-slate-400 font-medium">Total de mentorias</span>
              <p className="text-3xl font-extrabold text-slate-100">{vinculos.length}</p>
              <p className="text-xs text-slate-500">ativas e encerradas</p>
            </div>
          </div>

          {/* Solicitações em Destaque */}
          {solicitacoes.length > 0 && (
            <div className="p-6 rounded-2xl bg-(--mare-painel) border border-amber-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-amber-400 flex items-center gap-2">
                  <Icon name="mail" size={18} />
                  Solicitações Pendentes de Novos Mentorados ({solicitacoes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setAbaAtiva('solicitacoes')}
                  className="text-xs text-sky-400 hover:text-sky-300 font-medium"
                >
                  Ver todas
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {solicitacoes.slice(0, 2).map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-(--mare-noite) border border-(--mare-contorno) space-y-3"
                  >
                    <div>
                      <h4 className="font-bold text-white text-sm">{s.mentoradoNome}</h4>
                      <p className="text-xs text-slate-400">{s.mentoradoEmail}</p>
                    </div>
                    <p className="text-xs text-slate-300 italic bg-(--mare-painel) p-3 rounded-xl border border-(--mare-contorno)">
                      "{s.objetivo}"
                    </p>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleResponder(s.id, false)}
                        className="mare-botao mare-botao-perigo"
                      >
                        Recusar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModalAceitar(s);
                          setLinkReuniaoAceite(perfilMentor?.linkReuniaoPadrao || '');
                        }}
                        className="mare-botao mare-botao-primario"
                      >
                        Aceitar Mentoria
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lista Resumida de Mentorados */}
          <div className="p-6 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) space-y-4">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Icon name="users" size={18} className="text-sky-400" />
              Seus Mentorados Ativos ({mentorados.length})
            </h3>

            {mentorados.length === 0 ? (
              <p className="text-sm text-slate-400 italic">
                Você ainda não possui mentorados ativos. Quando aceitar solicitações, eles aparecerão aqui.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mentorados.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-(--mare-noite) border border-(--mare-contorno) hover:border-sky-500/50 transition-all space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full mentoria-avatar flex items-center justify-center font-bold text-white text-sm">
                        {(m.mentoradoNome || 'M').charAt(0).toUpperCase()}
                      </div>
                      <div className="truncate">
                        <h4 className="font-bold text-white text-sm truncate">{m.mentoradoNome}</h4>
                        <p className="text-xs text-slate-400 truncate">{m.mentoradoEmail}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-(--mare-contorno)">
                      <button
                        type="button"
                        onClick={() => {
                          setMentoradoFoco(m);
                          setAbaAtiva('evolucao');
                        }}
                        className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                      >
                        Ver Evolução & Ilhas →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMentoradoFoco(m);
                          setAbaAtiva('chat');
                        }}
                        className="p-1.5 rounded-lg bg-(--mare-painel-hover) hover:bg-(--mare-acao) text-slate-300 hover:text-white transition-colors"
                        title="Abrir chat"
                      >
                        <Icon name="message-square" size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MEUS MENTORADOS */}
      {abaAtiva === 'mentorados' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno)">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Icon name="users" size={22} className="text-sky-400" />
                Mentorados ativos
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Acompanhe quem você orienta e gerencie as salas individuais de reunião.
              </p>
            </div>
          </div>

          {!mentorados.length && <p className="text-sm text-farol-muted">Nenhum mentorado ativo no momento.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {mentorados.map((m) => (
              <div
                key={m.id}
                className="p-6 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full mentoria-avatar flex items-center justify-center font-bold text-white text-base">
                      {(m.mentoradoNome || 'M').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">{m.mentoradoNome}</h3>
                      <p className="text-xs text-slate-400">{m.mentoradoEmail}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
                    Ativo
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) text-xs text-slate-300">
                  <strong className="block text-slate-400 mb-0.5">Objetivo Declarado:</strong>
                  {m.objetivo || 'Desenvolvimento contínuo'}
                </div>

                {/* Link de Reunião do Vínculo */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) text-xs">
                  {linkHttp(m.linkReuniao || perfilMentor?.linkReuniaoPadrao) ? (
                    <a className="text-sky-300 inline-flex items-center gap-1.5 hover:underline"
                      href={linkHttp(m.linkReuniao || perfilMentor?.linkReuniaoPadrao)}
                      target="_blank" rel="noreferrer">
                      Entrar na reunião <Icon name="externalLink" size={14} />
                    </a>
                  ) : <span className="text-farol-muted">Sala não configurada</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setErroAcao('');
                      setModalLink(m);
                      setNovoLink(m.linkReuniao || '');
                    }}
                    className="text-xs text-slate-300 hover:text-white underline shrink-0"
                  >
                    Alterar link
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-(--mare-contorno)">
                  <button
                    type="button"
                    onClick={() => {
                      setMentoradoFoco(m);
                      setAbaAtiva('evolucao');
                    }}
                    className="mare-botao mare-botao-primario flex-1"
                  >
                    Acompanhar Evolução
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMentoradoFoco(m);
                      setAbaAtiva('chat');
                    }}
                    className="mare-botao"
                  >
                    <Icon name="message-square" size={14} />
                    <span>Chat</span>
                  </button>
                  <button type="button" disabled={encerrandoId != null} onClick={() => encerrar(m)}
                    className="mare-botao mare-botao-perigo">
                    {encerrandoId === m.id ? 'Encerrando…' : 'Encerrar mentoria'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <section className="space-y-3" aria-labelledby="historico-mentorados">
            <h2 id="historico-mentorados" className="text-base font-bold">Histórico de mentorias</h2>
            {historico.length ? (
              <ul className="divide-y divide-farol-border rounded-xl border border-farol-border bg-farol-dashboard-card">
                {historico.map((vinculo) => (
                  <li key={vinculo.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{vinculo.mentoradoNome}</p>
                      {vinculo.objetivo && <p className="text-sm text-farol-muted break-words">{vinculo.objetivo}</p>}
                    </div>
                    <p className="text-sm text-farol-muted">
                      Encerrada{vinculo.encerradoEm ? ` em ${new Date(vinculo.encerradoEm).toLocaleDateString('pt-BR')}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-farol-muted">Nenhuma mentoria encerrada.</p>}
          </section>
        </div>
      )}

      {/* 3. EVOLUÇÃO DO MENTORADO */}
      {(abaAtiva === 'evolucao' || abaAtiva === 'acompanhamento') && (
        <ErrorBoundary fallbackTitle="Falha ao renderizar a evolução do mentorado">
          <AcompanhamentoMentorado
            mentorados={mentorados}
            mentoradoSelecionadoInicial={mentoradoAtual}
            onAbrirChat={(m) => {
              setMentoradoFoco(m);
              setAbaAtiva('chat');
            }}
            onCriarOrientacao={(m) => {
              setMentoradoFoco(m);
              setAbaAtiva('orientacoes');
            }}
          />
        </ErrorBoundary>
      )}

      {/* 4. CHAT COM MENTORADOS */}
      {abaAtiva === 'chat' && (
        <div className="mentoria-chat-painel">
          {mentorados.length > 1 && (
            <select
              className="mare-campo mentoria-chat-seletor"
              aria-label="Conversa com mentorado"
              value={mentoradoAtual?.id || ''}
              onChange={(event) => setMentoradoFoco(mentorados.find(({ id }) => String(id) === event.target.value))}
            >
              {mentorados.map((mentorado) => (
                <option key={mentorado.id} value={mentorado.id}>{mentorado.mentoradoNome}</option>
              ))}
            </select>
          )}
          {/* Seletor Lateral */}
          <div className="mentoria-chat-contatos space-y-3 rounded-2xl border border-(--mare-contorno) bg-(--mare-painel) p-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">
              Conversas ({mentorados.length})
            </h3>
            {mentorados.map((m) => {
              const selecionado = mentoradoAtual?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={selecionado}
                  onClick={() => setMentoradoFoco(m)}
                  className={`w-full text-left p-3 rounded-xl flex items-center gap-3 transition-all ${
                    selecionado
                      ? 'bg-(--mare-acao) text-white'
                      : 'hover:bg-(--mare-painel-hover) text-slate-300'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full mentoria-avatar flex items-center justify-center font-bold text-xs">
                    {(m.mentoradoNome || 'M').charAt(0).toUpperCase()}
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold truncate">{m.mentoradoNome}</p>
                    <p className="text-[11px] opacity-70 truncate">{m.mentoradoEmail}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Área do Chat */}
          {mentoradoAtual && (
            <ChatMentoria
              key={mentoradoAtual.id}
              vinculoId={mentoradoAtual.id}
              nomeContato={mentoradoAtual.mentoradoNome}
              cargoContato="Mentorado"
            />
          )}
        </div>
      )}

      {/* 5. REUNIÕES */}
      {abaAtiva === 'reunioes' && (
        <div className="space-y-4">
          {mentorados.length > 1 && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-(--mare-painel) border border-(--mare-contorno) text-xs">
              <span className="text-slate-400">Gerenciando reuniões de:</span>
              <select
                value={mentoradoAtual?.id || ''}
                onChange={(e) => {
                  const achado = mentorados.find((m) => m.id === Number(e.target.value));
                  if (achado) setMentoradoFoco(achado);
                }}
                className="mare-campo mentoria-campo-compacto"
              >
                {mentorados.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.mentoradoNome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mentoradoAtual ? (
            <ReunioesMentoria
              vinculoId={mentoradoAtual.id}
              linkPadrao={mentoradoAtual.linkReuniao || perfilMentor?.linkReuniaoPadrao}
              permiteAgendar={true}
              tituloSeção={`Agenda de Reuniões com ${mentoradoAtual.mentoradoNome}`}
            />
          ) : (
            <div className="p-8 text-center text-slate-400">
              Nenhum mentorado vinculado para gerenciar reuniões.
            </div>
          )}
        </div>
      )}

      {/* 6. ORIENTAÇÕES */}
      {abaAtiva === 'orientacoes' && (
        <div className="space-y-4">
          {mentorados.length > 1 && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-(--mare-painel) border border-(--mare-contorno) text-xs">
              <span className="text-slate-400">Orientações de:</span>
              <select
                value={mentoradoAtual?.id || ''}
                onChange={(e) => {
                  const achado = mentorados.find((m) => m.id === Number(e.target.value));
                  if (achado) setMentoradoFoco(achado);
                }}
                className="mare-campo mentoria-campo-compacto"
              >
                {mentorados.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.mentoradoNome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mentoradoAtual ? (
            <OrientacoesMentoria
              vinculoId={mentoradoAtual.id}
              ehMentor={true}
              tituloSeção={`Orientações Passadas para ${mentoradoAtual.mentoradoNome}`}
            />
          ) : (
            <div className="p-8 text-center text-slate-400">
              Nenhum mentorado vinculado para registrar orientações.
            </div>
          )}
        </div>
      )}

      {/* 7. SOLICITAÇÕES */}
      {abaAtiva === 'solicitacoes' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno)">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Icon name="mail" size={22} className="text-sky-400" />
              Solicitações de Mentoria ({solicitacoes.length})
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Avalie os objetivos dos interessados e decida se pode orientá-los.
            </p>
          </div>

          {solicitacoes.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) text-slate-400">
              Nenhuma solicitação pendente no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {solicitacoes.map((s) => (
                <div
                  key={s.id}
                  className="p-6 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base">{s.mentoradoNome}</h3>
                      <p className="text-xs text-slate-400">{s.mentoradoEmail}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950 text-amber-300 border border-amber-800">
                      Pendente
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) text-xs text-slate-200">
                    <strong className="block text-slate-400 mb-1">Objetivo Informado pelo Aluno:</strong>
                    "{s.objetivo}"
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleResponder(s.id, false)}
                      className="mare-botao mare-botao-perigo"
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalAceitar(s);
                        setLinkReuniaoAceite(perfilMentor?.linkReuniaoPadrao || '');
                      }}
                      className="mare-botao mare-botao-primario"
                    >
                      Aceitar e Conectar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. MEU PERFIL */}
      {abaAtiva === 'perfil' && (
        <div className="p-8 rounded-3xl bg-(--mare-painel) border border-(--mare-contorno) space-y-6 max-w-2xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Icon name="user" size={22} className="text-sky-400" />
            Dados do Perfil de Mentor
          </h2>

          <div className="space-y-4">
            <div>
              <span className="text-xs text-slate-400">Nome e Cargo:</span>
              <p className="text-base font-bold text-white">{perfilMentor?.nome} - {perfilMentor?.cargo}</p>
            </div>

            <div>
              <span className="text-xs text-slate-400">Área de Atuação:</span>
              <p className="text-sm text-slate-200">{perfilMentor?.area}</p>
            </div>

            <div>
              <span className="text-xs text-slate-400">Apresentação / Bio:</span>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed bg-(--mare-noite) p-3.5 rounded-xl border border-(--mare-contorno)">
                {perfilMentor?.bio}
              </p>
            </div>

            <div>
              <span className="text-xs text-slate-400">Habilidades e Tags:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {(perfilMentor?.habilidades || []).map((h, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-(--mare-painel-hover) border border-(--mare-contorno) text-xs text-slate-300">
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-400">Link Fixo de Reunião Padrão:</span>
              <p className="text-xs text-sky-400 mt-0.5 truncate">{perfilMentor?.linkReuniaoPadrao}</p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Disponibilidade</span>
              <p className="text-sm text-slate-200">{perfilMentor?.disponibilidade?.join(', ') || 'A combinar'}</p>
            </div>
            {linkHttp(perfilMentor?.linkedin) && (
              <a href={linkHttp(perfilMentor.linkedin)} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-sky-300 hover:underline">
                Perfil no LinkedIn <Icon name="externalLink" size={14} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Modal Aceitar Solicitação */}
      {modalAceitar && (
        <DialogoMare className="mentoria-modal mentoria-modal-compacto" aria-labelledby="aceitar-mentoria-titulo" bloqueado={respondendo}
          onFechar={() => { setModalAceitar(null); setErroAcao(''); }}>
          <div className="space-y-4">
            <h3 id="aceitar-mentoria-titulo" className="text-lg font-bold text-white">Aceitar Mentoria de {modalAceitar.mentoradoNome}</h3>
            <p className="text-xs text-slate-300">
              Confirme ou personalize o link de videoconferência para as reuniões com este mentorado.
            </p>

            <div>
              <label htmlFor="sala-aceite-mentoria" className="block text-xs font-semibold text-slate-400 mb-1">
                Link de Reunião (Google Meet, Zoom, etc.)
              </label>
              <input
                id="sala-aceite-mentoria"
                type="url"
                required
                value={linkReuniaoAceite}
                onChange={(e) => setLinkReuniaoAceite(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="mare-campo"
              />
            </div>

            {erroAcao && <p role="alert" className="mare-aviso-erro"><Icon name="alertCircle" size={18} />{erroAcao}</p>}
            <div className="mentoria-acoes-modal">
              <button
                type="button"
                disabled={respondendo}
                onClick={() => { setModalAceitar(null); setErroAcao(''); }}
                className="mare-botao"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={respondendo}
                onClick={() => handleResponder(modalAceitar.id, true, linkReuniaoAceite)}
                className="mare-botao mare-botao-primario"
              >
                {respondendo ? 'Conectando...' : 'Confirmar e Iniciar'}
              </button>
            </div>
          </div>
        </DialogoMare>
      )}

      {/* Modal Atualizar Link do Vínculo */}
      {modalLink && (
        <DialogoMare className="mentoria-modal mentoria-modal-compacto" aria-labelledby="alterar-sala-titulo" bloqueado={salvandoLink}
          onFechar={() => { setModalLink(null); setErroAcao(''); }}>
          <div className="space-y-4">
            <h3 id="alterar-sala-titulo" className="text-lg font-bold text-white">Alterar link de reunião</h3>
            <form onSubmit={handleSalvarLinkVinculo} className="space-y-4">
              <div>
                <label htmlFor="novo-link-mentoria" className="block text-xs font-semibold text-slate-400 mb-1">
                  Novo Link de Reunião
                </label>
                <input
                  id="novo-link-mentoria"
                  type="url"
                  required
                  value={novoLink}
                  onChange={(e) => setNovoLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="mare-campo"
                />
              </div>

              {erroAcao && <p role="alert" className="mare-aviso-erro"><Icon name="alertCircle" size={18} />{erroAcao}</p>}
              <div className="mentoria-acoes-modal">
                <button
                  type="button"
                  disabled={salvandoLink}
                  onClick={() => { setModalLink(null); setErroAcao(''); }}
                  className="mare-botao"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoLink}
                  className="mare-botao mare-botao-primario"
                >
                  {salvandoLink ? 'Salvando...' : 'Salvar Link'}
                </button>
              </div>
            </form>
          </div>
        </DialogoMare>
      )}
    </div>
  );
}
