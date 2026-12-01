import { useState, useEffect, useCallback } from 'react';
import {
  listarReunioesMentoria,
  criarReuniaoMentoria,
  atualizarStatusReuniao,
} from '../../services/mentoriaApi.js';
import Icon from '../../components/Icon.jsx';
import DialogoMare from '../../components/DialogoMare.jsx';

export default function ReunioesMentoria({
  vinculoId,
  linkPadrao = '',
  permiteAgendar = true,
  tituloSeção = 'Sessões e Reuniões de Mentoria',
}) {
  const [reunioes, setReunioes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagemSucesso, setMensagemSucesso] = useState('');

  // Modal de Agendamento
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [pauta, setPauta] = useState('');
  const [dataHora, setDataHora] = useState('');
  const [duracaoMinutos, setDuracaoMinutos] = useState(60);
  const [linkReuniao, setLinkReuniao] = useState(linkPadrao || '');

  const carregarReunioes = useCallback(async () => {
    if (!vinculoId) return;
    setCarregando(true);
    setErro('');

    try {
      const lista = await listarReunioesMentoria(vinculoId);
      setReunioes(lista || []);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar reuniões.');
    } finally {
      setCarregando(false);
    }
  }, [vinculoId]);

  useEffect(() => {
    carregarReunioes();
  }, [carregarReunioes]);

  async function handleAgendar(e) {
    e.preventDefault();
    if (!titulo.trim() || !dataHora) {
      alert('Por favor, informe ao menos o título e a data/hora da reunião.');
      return;
    }

    setSalvando(true);
    setErro('');

    try {
      const nova = await criarReuniaoMentoria(vinculoId, {
        titulo: titulo.trim(),
        pauta: pauta.trim() || null,
        dataHora,
        duracaoMinutos: Number(duracaoMinutos) || 60,
        linkReuniao: linkReuniao.trim() || linkPadrao || null,
      });

      setReunioes((prev) => [...prev, nova].sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora)));
      setModalAberto(false);
      setTitulo('');
      setPauta('');
      setDataHora('');
      setMensagemSucesso('Reunião agendada com sucesso!');
      setTimeout(() => setMensagemSucesso(''), 4000);
    } catch (err) {
      setErro(err.message || 'Não foi possível agendar a reunião.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleMudarStatus(reuniaoId, novoStatus) {
    try {
      const atualizada = await atualizarStatusReuniao(reuniaoId, novoStatus);
      setReunioes((prev) =>
        prev.map((r) => (r.id === reuniaoId ? atualizada : r))
      );
      setMensagemSucesso(`Status atualizado para ${novoStatus}.`);
      setTimeout(() => setMensagemSucesso(''), 3000);
    } catch (err) {
      alert(err.message || 'Erro ao atualizar status da reunião.');
    }
  }

  function formatarDataHora(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleString('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  }

  const agora = new Date();
  const proximasReunioes = reunioes.filter(
    (r) => r.status === 'AGENDADA' && new Date(r.dataHora) >= agora
  );
  const reunioesPassadasOuFinalizadas = reunioes.filter(
    (r) => r.status !== 'AGENDADA' || new Date(r.dataHora) < agora
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno)">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Icon name="calendar" size={22} className="text-sky-400" />
            {tituloSeção}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Acompanhe suas sessões síncronas, pautas combinadas e links de videoconferência.
          </p>
        </div>

        {permiteAgendar && (
          <button
            type="button"
            onClick={() => {
              setLinkReuniao(linkPadrao || '');
              setErro('');
              setModalAberto(true);
            }}
            className="mare-botao mare-botao-primario"
          >
            <Icon name="plus" size={16} />
            <span>Agendar Reunião</span>
          </button>
        )}
      </div>

      {mensagemSucesso && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-sm flex items-center gap-2">
          <Icon name="check" size={18} className="text-emerald-400" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {erro && !modalAberto && (
        <div role="alert" className="mare-aviso-erro">
          <Icon name="alertCircle" size={18} />
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="p-12 text-center text-slate-400">
          <span className="animate-spin inline-block mr-2">◌</span> Carregando reuniões...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Próximas Reuniões */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-200 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              Próximas Reuniões ({proximasReunioes.length})
            </h3>

            {proximasReunioes.length === 0 ? (
              <div className="p-8 rounded-2xl bg-(--mare-painel)/70 border border-(--mare-contorno) text-center text-slate-400 text-sm">
                Nenhuma reunião futura agendada no momento.
              </div>
            ) : (
              proximasReunioes.map((r) => (
                <div
                  key={r.id}
                  className="p-5 rounded-2xl bg-(--mare-painel) border border-(--mare-contorno) hover:border-sky-500/50 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-slate-100 text-base">{r.titulo}</h4>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-950/70 text-emerald-300 border border-emerald-800">
                      Agendada
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5 text-sky-300 font-medium">
                      <Icon name="clock" size={14} />
                      {formatarDataHora(r.dataHora)}
                    </span>
                    <span>•</span>
                    <span>{r.duracaoMinutos || 60} minutos</span>
                  </div>

                  {r.pauta && (
                    <div className="p-3 rounded-xl bg-(--mare-noite) border border-(--mare-contorno) text-xs text-slate-300 leading-relaxed">
                      <strong className="text-slate-400 block mb-1">Pauta / Tópicos:</strong>
                      {r.pauta}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {r.linkReuniao ? (
                      <a
                        href={r.linkReuniao}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mare-botao mare-botao-primario"
                      >
                        <Icon name="video" size={14} />
                        <span>Entrar na Reunião</span>
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500 italic">Sem link configurado</span>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMudarStatus(r.id, 'REALIZADA')}
                        className="mare-botao"
                        title="Marcar como realizada"
                      >
                        Concluir
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMudarStatus(r.id, 'CANCELADA')}
                        className="mare-botao mare-botao-perigo"
                        title="Cancelar reunião"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Histórico / Realizadas */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-300 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
              Histórico de Reuniões ({reunioesPassadasOuFinalizadas.length})
            </h3>

            {reunioesPassadasOuFinalizadas.length === 0 ? (
              <div className="p-8 rounded-2xl bg-(--mare-painel)/40 border border-(--mare-contorno) text-center text-slate-500 text-sm">
                Nenhum histórico anterior de reuniões.
              </div>
            ) : (
              reunioesPassadasOuFinalizadas.map((r) => {
                const ehRealizada = r.status === 'REALIZADA';
                const ehCancelada = r.status === 'CANCELADA';
                return (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl bg-(--mare-painel)/60 border border-(--mare-contorno) space-y-2 opacity-85"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-slate-300 text-sm">{r.titulo}</h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          ehRealizada
                            ? 'bg-blue-950/60 text-blue-300 border-blue-800'
                            : ehCancelada
                            ? 'bg-rose-950/60 text-rose-300 border-rose-800'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {ehRealizada ? 'Realizada' : ehCancelada ? 'Cancelada' : 'Finalizada'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">
                      {formatarDataHora(r.dataHora)} • {r.duracaoMinutos || 60} min
                    </p>

                    {r.pauta && (
                      <p className="text-xs text-slate-400 italic bg-(--mare-noite)/50 p-2 rounded-lg border border-(--mare-contorno)/50">
                        {r.pauta}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Modal de Agendamento */}
      {modalAberto && (
        <DialogoMare
          className="mentoria-modal"
          aria-labelledby="agendar-reuniao-titulo"
          bloqueado={salvando}
          onFechar={() => setModalAberto(false)}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-(--mare-contorno) pb-3">
              <h3 id="agendar-reuniao-titulo" className="text-lg font-bold text-white flex items-center gap-2">
                <Icon name="calendar" size={20} className="text-sky-400" />
                Agendar Reunião de Mentoria
              </h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="mare-botao mentoria-fechar"
                disabled={salvando}
                aria-label="Fechar modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAgendar} className="space-y-4">
              <div>
                <label htmlFor="reuniao-titulo" className="block text-xs font-semibold text-slate-300 mb-1">
                  Título da Reunião *
                </label>
                <input
                  id="reuniao-titulo"
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Alinhamento de Metas e Revisão do Mapa"
                  className="mare-campo"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reuniao-dataHora" className="block text-xs font-semibold text-slate-300 mb-1">
                    Data e Hora *
                  </label>
                  <input
                    id="reuniao-dataHora"
                    type="datetime-local"
                    required
                    value={dataHora}
                    onChange={(e) => setDataHora(e.target.value)}
                    className="mare-campo"
                  />
                </div>

                <div>
                  <label htmlFor="reuniao-duracaoMinutos" className="block text-xs font-semibold text-slate-300 mb-1">
                    Duração (minutos)
                  </label>
                  <select
                    id="reuniao-duracaoMinutos"
                    value={duracaoMinutos}
                    onChange={(e) => setDuracaoMinutos(e.target.value)}
                    className="mare-campo"
                  >
                    <option value={30}>30 minutos</option>
                    <option value={45}>45 minutos</option>
                    <option value={60}>60 minutos (1 hora)</option>
                    <option value={90}>90 minutos (1h 30m)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reuniao-linkReuniao" className="block text-xs font-semibold text-slate-300 mb-1">
                  Link da Videoconferência (Google Meet, Zoom, etc.)
                </label>
                <input
                  id="reuniao-linkReuniao"
                  type="url"
                  value={linkReuniao}
                  onChange={(e) => setLinkReuniao(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="mare-campo"
                />
              </div>

              <div>
                <label htmlFor="reuniao-pauta" className="block text-xs font-semibold text-slate-300 mb-1">
                  Pauta e Tópicos a Discutir
                </label>
                <textarea
                  id="reuniao-pauta"
                  rows={3}
                  value={pauta}
                  onChange={(e) => setPauta(e.target.value)}
                  placeholder="Dúvidas específicas, feedback sobre tarefas, próximos passos..."
                  className="mare-campo resize-none"
                />
              </div>

              {erro && <p role="alert" className="mare-aviso-erro"><Icon name="alertCircle" size={18} />{erro}</p>}

              <div className="mentoria-acoes-modal">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="mare-botao"
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="mare-botao mare-botao-primario"
                >
                  {salvando ? 'Salvando...' : 'Confirmar Agendamento'}
                </button>
              </div>
            </form>
          </div>
        </DialogoMare>
      )}
    </div>
  );
}
